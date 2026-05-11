from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json
import os

app = FastAPI()

# Allow CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

# Load Dataset
dataset_path = os.path.join(os.path.dirname(__file__), '..', 'dataset', 'i_rasa_perfumes_dataset.json')
try:
    with open(dataset_path, 'r', encoding='utf-8') as f:
        dataset = json.load(f)
except FileNotFoundError:
    print(f"Dataset not found at {dataset_path}")
    dataset = {
        "brand": "I Rasa Perfumes",
        "contacts": ["9823833303"],
        "address": "Infront of Pagdi Ganesh Mandir, Saraf Bazar, Nashik",
        "instagram": "@i_rasa_perfumes",
        "products": []
    }

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str

@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    text = req.message.strip()
    text_lower = text.lower()

    categories = sorted({p['category'] for p in dataset['products']})

    def category_response(category_name):
        items = [f"• {p['name']}" for p in dataset['products'] if p['category'].lower() == category_name.lower()]
        if not items:
            return None
        items_html = "<br>".join(items)
        return f"Here are the perfumes in {category_name} at ₹399 each:<br>{items_html}"

    if text_lower in ['hi', 'hello', 'hey']:
        response = "Hello! How can I assist you with I Rasa Perfumes today?"

    elif any(word in text_lower for word in ['address', 'location', 'where']):
        response = (
            f"Our store is located at:<br><strong>{dataset['address']}</strong><br><br>"
            f"📍 <strong>I Rasa Perfumes</strong><br>"
            f"<a href='https://maps.app.goo.gl/RjyDvFBtBhnWx3CLA' target='_blank' style='color: #a78bfa; text-decoration: none;'><strong>View on Google Maps →</strong></a><br><br>"
            "We'd love to see you!"
        )

    elif any(word in text_lower for word in ['contact', 'phone', 'number', 'call']):
        contacts = "<br>📞 ".join(dataset['contacts'])
        response = f"You can reach us at:<br>📞 {contacts}"

    elif any(word in text_lower for word in ['instagram', 'insta', 'social']):
        response = f"Follow us on Instagram: <strong>{dataset['instagram']}</strong> for the latest updates!"

    elif any(word in text_lower for word in ['price', 'cost', 'how much']):
        response = "All our premium perfumes are uniformly priced at just <strong>₹399</strong>! 💎"

    elif text_lower in ["collections (men's, women's, gifts)", 'collections']:
        category_list = [f"• {category}" for category in categories]
        categories_html = "<br>".join(category_list)
        response = f"Pick category:<br>{categories_html}"

    else:
        matched_category = next((category for category in categories if category.lower() == text_lower), None)
        if matched_category:
            response = category_response(matched_category)
        else:
            found_product = next((p for p in dataset['products'] if p['name'].lower() == text_lower), None)
            if found_product:
                response = (
                    f"Yes, we have <strong>{found_product['name']}</strong>! "
                    f"It is part of our {found_product['category']} and costs ₹{found_product['price']}.")
            else:
                partial_product = next((p for p in dataset['products'] if p['name'].lower() in text_lower), None)
                if partial_product:
                    response = (
                        f"Yes, we have <strong>{partial_product['name']}</strong>! "
                        f"It is part of our {partial_product['category']} and costs ₹{partial_product['price']}.")
                else:
                    response = (
                        "I'm not quite sure about that. Try asking about our <strong>Collections</strong>, "
                        "<strong>address</strong>, <strong>contact info</strong>, or the <strong>price</strong> of our perfumes!")

    return ChatResponse(response=response)

@app.get("/categories")
async def get_categories():
    categories = sorted({p['category'] for p in dataset['products']})
    return {"categories": categories}
