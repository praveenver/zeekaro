from fastapi import FastAPI, APIRouter, HTTPException, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import random
import asyncio
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    phone: str
    name: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class SendOTPRequest(BaseModel):
    phone: str

class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str

class AuthResponse(BaseModel):
    token: str
    user: User

class Appliance(BaseModel):
    id: str
    name: str
    base_price: int
    icon: str

class BidRequest(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    appliance_id: str
    appliance_name: str
    user_budget: int
    status: str = "pending"  # pending, bidding, completed
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CreateBidRequest(BaseModel):
    appliance_id: str
    appliance_name: str
    user_budget: int

class TechnicianBid(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    bid_request_id: str
    technician_name: str
    rating: float
    price: int
    eta_minutes: int
    status: str = "active"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Order(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    bid_request_id: str
    appliance_name: str
    technician_name: str
    technician_rating: float
    final_price: int
    eta_minutes: int
    status: str = "placed"  # placed, confirmed, in_progress, completed
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CreateOrderRequest(BaseModel):
    bid_request_id: str
    bid_id: str

# Authentication endpoints
@api_router.post("/auth/send-otp")
async def send_otp(request: SendOTPRequest):
    """Mock OTP sending - in real app would send SMS"""
    return {"success": True, "message": "OTP sent successfully", "mock_otp": "123456"}

@api_router.post("/auth/verify-otp", response_model=AuthResponse)
async def verify_otp(request: VerifyOTPRequest):
    """Mock OTP verification - accepts any 6-digit code"""
    if len(request.otp) != 6:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    # Check if user exists
    user_doc = await db.users.find_one({"phone": request.phone})
    
    if user_doc:
        user = User(
            id=user_doc["id"],
            phone=user_doc["phone"],
            name=user_doc.get("name"),
            created_at=user_doc["created_at"]
        )
    else:
        # Create new user
        user = User(phone=request.phone, name=f"User {request.phone[-4:]}")
        await db.users.insert_one(user.dict())
    
    # Generate mock token
    token = f"token_{user.id}"
    
    return AuthResponse(token=token, user=user)

# Appliance endpoints
@api_router.get("/appliances", response_model=List[Appliance])
async def get_appliances():
    """Get all appliances"""
    appliances = [
        Appliance(id="1", name="AC Repair", base_price=499, icon="❄️"),
        Appliance(id="2", name="Washing Machine Repair", base_price=349, icon="🌀"),
        Appliance(id="3", name="Refrigerator (Fridge) Repair", base_price=399, icon="🧊"),
        Appliance(id="4", name="Microwave Repair", base_price=299, icon="🔥"),
        Appliance(id="5", name="Geyser Repair", base_price=399, icon="♨️"),
        Appliance(id="6", name="Water Purifier (RO) Repair", base_price=249, icon="💧"),
        Appliance(id="7", name="Television Repair", base_price=449, icon="📺"),
        Appliance(id="8", name="Gas Stove Repair", base_price=299, icon="🔥"),
        Appliance(id="9", name="Camera Repair", base_price=599, icon="📷"),
        Appliance(id="10", name="Fan Repair", base_price=199, icon="🌪️"),
        Appliance(id="11", name="Inverter Repair", base_price=699, icon="🔋"),
    ]
    return appliances

# Bid request endpoints
@api_router.post("/bid-requests", response_model=BidRequest)
async def create_bid_request(request: CreateBidRequest, authorization: str = Header(None)):
    """Create a new bid request"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    # Extract user_id from token (mock)
    user_id = authorization.replace("Bearer token_", "")
    
    bid_request = BidRequest(
        user_id=user_id,
        appliance_id=request.appliance_id,
        appliance_name=request.appliance_name,
        user_budget=request.user_budget
    )
    
    await db.bid_requests.insert_one(bid_request.dict())
    
    # Simulate technician bids being generated after a delay
    asyncio.create_task(generate_technician_bids(bid_request.id, request.user_budget))
    
    return bid_request

async def generate_technician_bids(bid_request_id: str, user_budget: int):
    """Generate mock technician bids after a delay"""
    # Wait 3-5 seconds to simulate real bidding
    await asyncio.sleep(random.uniform(3, 5))
    
    technician_names = [
        "Rajesh Kumar", "Amit Sharma", "Vijay Patel", "Suresh Reddy", "Prakash Singh"
    ]
    
    # Generate 3-5 bids
    num_bids = random.randint(3, 5)
    
    for i in range(num_bids):
        # Price varies around user budget
        price_variance = random.randint(-100, 150)
        price = max(user_budget + price_variance, int(user_budget * 0.7))
        
        bid = TechnicianBid(
            bid_request_id=bid_request_id,
            technician_name=random.choice(technician_names),
            rating=round(random.uniform(3.5, 5.0), 1),
            price=price,
            eta_minutes=random.choice([15, 20, 25, 30, 45, 60])
        )
        
        await db.technician_bids.insert_one(bid.dict())
        technician_names.remove(bid.technician_name)  # Avoid duplicate names
    
    # Update bid request status
    await db.bid_requests.update_one(
        {"id": bid_request_id},
        {"$set": {"status": "bidding"}}
    )

@api_router.get("/bid-requests/{bid_request_id}/bids", response_model=List[TechnicianBid])
async def get_technician_bids(bid_request_id: str):
    """Get all technician bids for a bid request"""
    bids = await db.technician_bids.find({"bid_request_id": bid_request_id}).to_list(100)
    return [TechnicianBid(**bid) for bid in bids]

# Order endpoints
@api_router.post("/orders", response_model=Order)
async def create_order(request: CreateOrderRequest, authorization: str = Header(None)):
    """Place an order by selecting a technician bid"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    user_id = authorization.replace("Bearer token_", "")
    
    # Get bid request
    bid_request = await db.bid_requests.find_one({"id": request.bid_request_id})
    if not bid_request:
        raise HTTPException(status_code=404, detail="Bid request not found")
    
    # Get selected technician bid
    technician_bid = await db.technician_bids.find_one({"id": request.bid_id})
    if not technician_bid:
        raise HTTPException(status_code=404, detail="Technician bid not found")
    
    # Create order
    order = Order(
        user_id=user_id,
        bid_request_id=request.bid_request_id,
        appliance_name=bid_request["appliance_name"],
        technician_name=technician_bid["technician_name"],
        technician_rating=technician_bid["rating"],
        final_price=technician_bid["price"],
        eta_minutes=technician_bid["eta_minutes"]
    )
    
    await db.orders.insert_one(order.dict())
    
    # Update bid request status
    await db.bid_requests.update_one(
        {"id": request.bid_request_id},
        {"$set": {"status": "completed"}}
    )
    
    return order

@api_router.get("/orders", response_model=List[Order])
async def get_user_orders(authorization: str = Header(None)):
    """Get all orders for the current user"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    user_id = authorization.replace("Bearer token_", "")
    
    orders = await db.orders.find({"user_id": user_id}).sort("created_at", -1).to_list(100)
    return [Order(**order) for order in orders]

@api_router.get("/orders/{order_id}", response_model=Order)
async def get_order_detail(order_id: str, authorization: str = Header(None)):
    """Get order details"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return Order(**order)

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
