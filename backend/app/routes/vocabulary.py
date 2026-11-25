from fastapi import APIRouter
from typing import List
from backend.app.schemas.pydantic_schemas import VocabularyItem

router = APIRouter(tags=["ISL Vocabulary"])

# Verified Indian Sign Language (ISLRTC) standards
ISL_VOCABULARY = [
    {
        "id": "namaste_hello",
        "sign_name": "Namaste_Hello",
        "display_name": "Namaste / Hello",
        "category": "Greetings",
        "difficulty": "Beginner",
        "description": "Traditional Indian greeting gesture. Both palms joined or dominant open hand held vertically in front of upper chest with fingers held straight together.",
        "hand_shape": "Flat open hand, all 5 fingers upright and touching.",
        "movement": "Hold upright steady in front of chest or bow head slightly.",
        "usage_example": "Namaste! Welcome to Galgotias University.",
        "reference_icon": "Hand"
    },
    {
        "id": "thank_you",
        "sign_name": "Thank_You",
        "display_name": "Thank You",
        "category": "Courtesy",
        "difficulty": "Beginner",
        "description": "Touch fingertips of dominant flat open hand to lips or chin, then move the hand gently forward towards the person you are thanking.",
        "hand_shape": "Flat hand, fingers together, palm facing inward then outward.",
        "movement": "Chin to forward outward movement.",
        "usage_example": "Thank you for supporting our project.",
        "reference_icon": "HeartHandshake"
    },
    {
        "id": "yes",
        "sign_name": "Yes",
        "display_name": "Yes",
        "category": "Responses",
        "difficulty": "Beginner",
        "description": "Make a closed fist (resembling a nodding head) and flex wrist up and down slightly.",
        "hand_shape": "Closed fist (S-shape) with thumb curled over fingers.",
        "movement": "Nod fist downwards twice from the wrist.",
        "usage_example": "Yes, I understand sign language.",
        "reference_icon": "CheckCircle"
    },
    {
        "id": "no",
        "sign_name": "No",
        "display_name": "No",
        "category": "Responses",
        "difficulty": "Beginner",
        "description": "Extend index and middle fingers together, then snap them down firmly onto the thumb pad, mimicking a rapid closing or negative motion.",
        "hand_shape": "Index and middle extended, snapping down onto thumb.",
        "movement": "Quick pinch tap motion.",
        "usage_example": "No, there is no problem.",
        "reference_icon": "XCircle"
    },
    {
        "id": "please",
        "sign_name": "Please",
        "display_name": "Please",
        "category": "Courtesy",
        "difficulty": "Beginner",
        "description": "Place flat open hand over the center of the chest and make a gentle circular motion clockwise.",
        "hand_shape": "Open flat palm facing inward against chest.",
        "movement": "Circular rubbing motion over sternum.",
        "usage_example": "Please help me learn ISL.",
        "reference_icon": "Sparkles"
    },
    {
        "id": "help",
        "sign_name": "Help",
        "display_name": "Help",
        "category": "Essential",
        "difficulty": "Intermediate",
        "description": "Non-dominant hand is held open flat palm up. Dominant hand makes a thumbs-up fist placed on the non-dominant palm, and both hands lift together slightly.",
        "hand_shape": "Thumbs-up fist placed atop flat palm platform.",
        "movement": "Upward lifting motion of both hands together.",
        "usage_example": "Do you need help with this?",
        "reference_icon": "LifeBuoy"
    },
    {
        "id": "good",
        "sign_name": "Good",
        "display_name": "Good / Super",
        "category": "Feedback",
        "difficulty": "Beginner",
        "description": "Classic thumbs-up sign held upright in front of chest, showing approval or excellence.",
        "hand_shape": "Thumb pointing vertically upwards, 4 fingers curled in fist.",
        "movement": "Hold steady or thrust forward slightly.",
        "usage_example": "That was a good presentation!",
        "reference_icon": "ThumbsUp"
    },
    {
        "id": "bad",
        "sign_name": "Bad",
        "display_name": "Bad",
        "category": "Feedback",
        "difficulty": "Beginner",
        "description": "Thumb pointing straight downwards from a closed fist, indicating dissatisfaction or negative quality.",
        "hand_shape": "Thumb pointing down, 4 fingers curled.",
        "movement": "Turn wrist down firmly.",
        "usage_example": "The weather was bad yesterday.",
        "reference_icon": "ThumbsDown"
    },
    {
        "id": "water",
        "sign_name": "Water",
        "display_name": "Water",
        "category": "Needs",
        "difficulty": "Beginner",
        "description": "Form a 'W' hand shape with index, middle, and ring fingers extended upright and separated. Tap the index finger near the side of the mouth/chin twice.",
        "hand_shape": "'W' hand shape (3 middle fingers upright, thumb on pinky).",
        "movement": "Double tap beside lips.",
        "usage_example": "Can I please have some water?",
        "reference_icon": "Droplets"
    },
    {
        "id": "food",
        "sign_name": "Food",
        "display_name": "Food / Eat",
        "category": "Needs",
        "difficulty": "Beginner",
        "description": "Cluster all five fingertips together pointing towards mouth (mimicking holding food) and tap towards lips twice.",
        "hand_shape": "Clustered O-hand shape (all fingertips touching).",
        "movement": "Tap towards mouth twice.",
        "usage_example": "Time to eat delicious food.",
        "reference_icon": "Utensils"
    },
    {
        "id": "mother",
        "sign_name": "Mother",
        "display_name": "Mother",
        "category": "Family",
        "difficulty": "Beginner",
        "description": "Open flat hand with thumb touching the side of the chin or cheek, signifying feminine family signs in ISL.",
        "hand_shape": "Open hand, fingers spread gently, thumb touching chin/cheek.",
        "movement": "Tap twice gently on the chin.",
        "usage_example": "My mother is supporting me.",
        "reference_icon": "Smile"
    },
    {
        "id": "father",
        "sign_name": "Father",
        "display_name": "Father",
        "category": "Family",
        "difficulty": "Beginner",
        "description": "Thumb or index finger touching the forehead or side of temple with open hand or index upright, signifying masculine family signs in ISL.",
        "hand_shape": "Open hand or index finger touching forehead.",
        "movement": "Tap twice gently on the forehead.",
        "usage_example": "My father is proud of this AI project.",
        "reference_icon": "UserCheck"
    },
    {
        "id": "i_love_you",
        "sign_name": "I_Love_You",
        "display_name": "I Love You",
        "category": "Expressions",
        "difficulty": "Beginner",
        "description": "Extend thumb, index, and pinky fingers while keeping middle and ring fingers curled down into palm. Palm faces the viewer.",
        "hand_shape": "I-L-Y hand shape (Thumb, Index, Pinky extended).",
        "movement": "Hold steady with palm facing front.",
        "usage_example": "I love you all for being here.",
        "reference_icon": "Heart"
    },
    {
        "id": "peace",
        "sign_name": "Peace",
        "display_name": "Peace",
        "category": "Expressions",
        "difficulty": "Beginner",
        "description": "V-sign formed by extending the index and middle fingers in a 'V' shape, with thumb holding ring and pinky fingers down. Palm faces forward.",
        "hand_shape": "V shape (Index and Middle fingers extended).",
        "movement": "Hold steady upright.",
        "usage_example": "Promoting peace and accessibility.",
        "reference_icon": "SmilePlus"
    },
    {
        "id": "stop",
        "sign_name": "Stop",
        "display_name": "Stop",
        "category": "Commands",
        "difficulty": "Beginner",
        "description": "Thrust dominant hand forward with open flat palm facing outward towards the viewer, fingers pointing straight up.",
        "hand_shape": "Open flat palm facing outward directly at camera.",
        "movement": "Firm forward extension.",
        "usage_example": "Stop and review the sentence.",
        "reference_icon": "Octagon"
    }
]

@router.get("/vocabulary", response_model=List[VocabularyItem])
def get_vocabulary():
    return ISL_VOCABULARY
