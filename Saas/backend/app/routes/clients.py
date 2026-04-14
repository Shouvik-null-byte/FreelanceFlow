@router.get("/clients")
async def get_clients(current_user: dict = Depends(get_current_user)):
    # 1. Verify user authentication
    # 2. Query database for user's clients
    response = supabase.table("clients")\
        .select("*")\
        .eq("user_id", current_user["id"])\
        .execute()
    
    # 3. Return data to frontend
    return response.data
