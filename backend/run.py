import asyncio
import sys
import uvicorn
import os

# FORCE PROACTOR LOOP FOR WINDOWS + PLAYWRIGHT
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

if __name__ == "__main__":
    # We run uvicorn programmatically to ensure the loop policy is respected
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
