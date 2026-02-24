from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uvicorn

from config import settings
from question_generator import QuestionGenerator
from code_evaluator import CodeEvaluator

# Initialize FastAPI app
app = FastAPI(
    title="AI Interview Platform API",
    description="LeetCode-style coding interview platform powered by AI",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize components
question_gen = QuestionGenerator()
code_eval = CodeEvaluator()

# Request/Response Models
class QuestionRequest(BaseModel):
    difficulty: str = "Medium"
    topic: str = "Arrays"

class CodeSubmission(BaseModel):
    question_id: str
    question_data: dict
    code: str
    language: str = "python"

# Store generated questions (in-memory for now)
questions_cache = {}

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "message": "AI Interview Platform API is running",
        "version": "1.0.0"
    }

@app.post("/api/generate-question")
async def generate_question(request: QuestionRequest):
    """
    Generate a new coding question
    
    Returns:
        Generated question with description, examples, and test cases
    """
    try:
        # Validate inputs
        valid_difficulties = ["Easy", "Medium", "Hard"]
        if request.difficulty not in valid_difficulties:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid difficulty. Must be one of: {', '.join(valid_difficulties)}"
            )
        
        # Generate question
        question = question_gen.generate_question(
            difficulty=request.difficulty,
            topic=request.topic
        )
        
        # Cache the question
        questions_cache[question["id"]] = question
        
        return {
            "success": True,
            "question": question
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating question: {str(e)}")

@app.post("/api/submit-code")
async def submit_code(submission: CodeSubmission):
    """
    Submit code for evaluation
    
    Returns:
        Evaluation results with test case results, AI feedback, and score
    """
    try:
        # Validate code submission
        if not submission.code or submission.code.strip() == "":
            raise HTTPException(
                status_code=400,
                detail="Code cannot be empty"
            )
        
        # Evaluate the code
        evaluation = code_eval.evaluate_code(
            question_data=submission.question_data,
            user_code=submission.code,
            language=submission.language
        )
        
        return {
            "success": True,
            "evaluation": evaluation
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error evaluating code: {str(e)}")

@app.get("/api/question/{question_id}")
async def get_question(question_id: str):
    """Get a specific question by ID"""
    if question_id not in questions_cache:
        raise HTTPException(status_code=404, detail="Question not found")
    
    return {
        "success": True,
        "question": questions_cache[question_id]
    }

@app.get("/api/topics")
async def get_topics():
    """Get available question topics"""
    return {
        "topics": [
            "Arrays",
            "Strings",
            "Linked Lists",
            "Trees",
            "Graphs",
            "Dynamic Programming",
            "Sorting & Searching",
            "Hash Tables",
            "Stacks & Queues",
            "Recursion"
        ]
    }

@app.get("/api/difficulties")
async def get_difficulties():
    """Get available difficulty levels"""
    return {
        "difficulties": ["Easy", "Medium", "Hard"]
    }

if __name__ == "__main__":
    # Validate settings on startup
    try:
        settings.validate()
        print("✓ Configuration validated successfully")
        print(f"✓ Using model: {settings.MODEL_NAME}")
        print(f"✓ Environment: {settings.ENVIRONMENT}")
    except ValueError as e:
        print(f"✗ Configuration error: {e}")
        print("Please create a .env file with your GROQ_API_KEY")
        exit(1)
    
    # Run the server
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.ENVIRONMENT == "development"
    )
