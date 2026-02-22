from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from middleware.auth import get_current_user
from models.conversation import ChatRequest, ChatResponse, Message
from services import groq_service
from bson import ObjectId
from datetime import datetime
import json

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])


async def _get_or_create_conversation(db, user_id: str) -> dict:
    """Get existing conversation or create new one."""
    conv = await db.conversations.find_one({"user_id": user_id})
    if not conv:
        doc = {
            "user_id": user_id,
            "messages": [],
            "summary": None,
            "updated_at": datetime.utcnow(),
        }
        result = await db.conversations.insert_one(doc)
        doc["_id"] = result.inserted_id
        return doc
    return conv


async def _execute_tool_call(tool_name: str, tool_args: dict, user_id: str, db) -> str:
    """Execute a Groq tool call and return result as string."""
    from bson import ObjectId
    from datetime import datetime

    if tool_name == "create_event":
        from services.groq_service import normalize_event_type
        now = datetime.utcnow()
        # Normalize event_type to valid enum value BEFORE inserting
        tool_args["event_type"] = normalize_event_type(tool_args.get("event_type", "other"))
        event_doc = {
            **tool_args,
            "user_id": user_id,
            "status": "upcoming",
            "google_event_id": None,
            "created_at": now,
            "updated_at": now,
        }
        # Ensure required defaults
        event_doc.setdefault("description", None)
        event_doc.setdefault("event_type", "other")
        event_doc.setdefault("start_time", None)
        event_doc.setdefault("end_time", None)
        event_doc.setdefault("venue_name", None)
        event_doc.setdefault("venue_address", None)
        event_doc.setdefault("latitude", None)
        event_doc.setdefault("longitude", None)
        event_doc.setdefault("is_multi_day", False)
        event_doc.setdefault("end_date", None)

        result = await db.events.insert_one(event_doc)

        # Try Google Calendar sync
        user = await db.users.find_one({"clerk_user_id": user_id})
        if user and user.get("google_calendar_connected") and user.get("google_access_token"):
            from services import calendar_service
            google_event_id = await calendar_service.create_google_event(
                user["google_access_token"],
                user.get("google_refresh_token"),
                tool_args,
            )
            if google_event_id:
                await db.events.update_one(
                    {"_id": result.inserted_id},
                    {"$set": {"google_event_id": google_event_id}},
                )

        return json.dumps({
            "success": True,
            "event_id": str(result.inserted_id),
            "title": tool_args.get("title"),
            "date": tool_args.get("date"),
        })

    elif tool_name == "list_events":
        query = {"user_id": user_id}
        if tool_args.get("date"):
            query["date"] = tool_args["date"]
        elif tool_args.get("date_from") or tool_args.get("date_to"):
            date_filter = {}
            if tool_args.get("date_from"):
                date_filter["$gte"] = tool_args["date_from"]
            if tool_args.get("date_to"):
                date_filter["$lte"] = tool_args["date_to"]
            query["date"] = date_filter

        events = []
        async for ev in db.events.find(query).sort("date", 1).limit(10):
            events.append({
                "id": str(ev["_id"]),
                "title": ev.get("title"),
                "date": ev.get("date"),
                "start_time": ev.get("start_time"),
                "venue_name": ev.get("venue_name"),
                "status": ev.get("status"),
            })
        return json.dumps({"events": events, "total": len(events)})

    elif tool_name == "update_event":
        event_id = tool_args.pop("event_id", None)
        if not event_id or not ObjectId.is_valid(event_id):
            return json.dumps({"error": "Invalid event ID"})
        update_data = {k: v for k, v in tool_args.items() if v is not None}
        update_data["updated_at"] = datetime.utcnow()
        result = await db.events.update_one(
            {"_id": ObjectId(event_id), "user_id": user_id},
            {"$set": update_data},
        )
        return json.dumps({"success": result.modified_count > 0, "event_id": event_id})

    elif tool_name == "delete_event":
        event_id = tool_args.get("event_id")
        if not event_id or not ObjectId.is_valid(event_id):
            return json.dumps({"error": "Invalid event ID"})
        result = await db.events.delete_one(
            {"_id": ObjectId(event_id), "user_id": user_id}
        )
        return json.dumps({"success": result.deleted_count > 0, "event_id": event_id})

    return json.dumps({"error": f"Unknown tool: {tool_name}"})


@router.post("", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    today = datetime.utcnow().date().isoformat()

    conv = await _get_or_create_conversation(db, user_id)
    messages = conv.get("messages", [])

    # Add today context to user message
    user_message_content = f"[Today: {today}] {request.message}"
    messages.append({"role": "user", "content": user_message_content})

    # Keep only last 20 messages for context window
    context_messages = messages[-20:]

    # First Groq call
    response = await groq_service.chat_with_groq(
        [{"role": m["role"], "content": m["content"]} for m in context_messages]
    )

    action_taken = None
    event_id = None

    # Handle tool calls
    if response.get("tool_calls"):
        tool_results = []
        for tool_call in response["tool_calls"]:
            tool_name = tool_call.function.name
            tool_args = json.loads(tool_call.function.arguments)
            tool_result = await _execute_tool_call(tool_name, tool_args, user_id, db)
            result_data = json.loads(tool_result)

            action_taken = tool_name
            if result_data.get("event_id"):
                event_id = result_data["event_id"]

            tool_results.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": tool_result,
            })

        # Second call with tool results
        context_messages.append({"role": "assistant", "content": response.get("content") or "", "tool_calls": [tc.__dict__ for tc in response["tool_calls"]]})
        context_messages.extend(tool_results)

        final_response = await groq_service.chat_with_groq(
            [{"role": m.get("role"), "content": m.get("content", "")} for m in context_messages if m.get("role") != "tool"],
            use_tools=False,
        )
        reply = final_response.get("content") or "Done! I've taken care of that for you."
    else:
        reply = response.get("content") or "I'm here to help you manage your schedule!"

    # Save messages
    now = datetime.utcnow()
    new_messages = [
        {"role": "user", "content": request.message, "timestamp": now},
        {"role": "assistant", "content": reply, "timestamp": now},
    ]
    await db.conversations.update_one(
        {"user_id": user_id},
        {
            "$push": {"messages": {"$each": new_messages}},
            "$set": {"updated_at": now},
        },
        upsert=True,
    )

    return ChatResponse(reply=reply, action_taken=action_taken, event_id=event_id)


@router.get("/history")
async def get_chat_history(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    conv = await db.conversations.find_one({"user_id": user_id})
    if not conv:
        return {"messages": []}
    messages = conv.get("messages", [])[-50:]  # Last 50 messages
    for m in messages:
        if "timestamp" in m and hasattr(m["timestamp"], "isoformat"):
            m["timestamp"] = m["timestamp"].isoformat()
    return {"messages": messages}


@router.delete("/history")
async def clear_chat_history(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    await db.conversations.update_one(
        {"user_id": user_id},
        {"$set": {"messages": [], "updated_at": datetime.utcnow()}},
    )
    return {"success": True}
