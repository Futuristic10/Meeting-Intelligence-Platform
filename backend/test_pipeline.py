import asyncio
from app.db.engine import async_session_maker
from app.models.meeting import Meeting
from app.services.meeting_service import process_meeting_pipeline
from sqlmodel import select

async def main():
    async with async_session_maker() as session:
        # Find a meeting that errored
        stmt = select(Meeting).where(Meeting.status == "error")
        result = await session.execute(stmt)
        meeting = result.scalars().first()
        
        if not meeting:
            print("No errored meeting found.")
            return
            
        print(f"Testing pipeline for meeting: {meeting.id}")
        
        try:
            await process_meeting_pipeline(session, meeting.id)
            print("Pipeline succeeded!")
        except Exception as e:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
