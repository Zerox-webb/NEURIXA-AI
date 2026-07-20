import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def check_db():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["neurixa"]
    print("Database collections:", await db.list_collection_names())
    
    # Let's see recent results
    cursor = db["results"].find({})
    results = await cursor.to_list(length=100)
    print(f"Total results in 'results': {len(results)}")
    for res in results:
        print(f"session_id: {res.get('session_id')}, user_id: {res.get('user_id')}, keys: {list(res.keys())}")
        
    # Let's see users
    users_cursor = db["users"].find({})
    users = await users_cursor.to_list(length=100)
    print(f"Total users: {len(users)}")
    for u in users:
        print(f"user _id: {str(u.get('_id'))}, email: {u.get('email')}")

if __name__ == "__main__":
    asyncio.run(check_db())
