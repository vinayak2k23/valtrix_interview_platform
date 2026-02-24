from langchain.prompts import PromptTemplate
import random

# Question Generation Prompt
QUESTION_GENERATION_PROMPT = PromptTemplate(
    input_variables=["difficulty", "topic", "seed"],
    template="""You are a coding interview expert. Generate a UNIQUE and CREATIVE coding problem similar to LeetCode questions.

Difficulty: {difficulty}
Topic: {topic}
Random seed (use this to inspire a fresh, unique problem): {seed}

IMPORTANT:
- Do NOT generate common problems like Two Sum, FizzBuzz, Fibonacci, or Reverse String.
- Create a BRAND NEW, ORIGINAL problem that is interesting and not trivially recognizable.
- Be creative with the problem scenario and context.

Generate the problem in the following JSON format ONLY (no extra text, just JSON):

{{
    "title": "Unique creative problem title",
    "difficulty": "{difficulty}",
    "topic": "{topic}",
    "description": "Detailed problem description with a creative real-world scenario",
    "examples": [
        {{
            "input": "example input",
            "output": "example output",
            "explanation": "why this output"
        }}
    ],
    "constraints": ["constraint 1", "constraint 2"],
    "test_cases": [
        {{
            "input": "test input",
            "expected_output": "expected result",
            "hidden": false
        }},
        {{
            "input": "test input 2",
            "expected_output": "expected result 2",
            "hidden": false
        }},
        {{
            "input": "edge case input",
            "expected_output": "edge case result",
            "hidden": true
        }}
    ],
    "starter_code": {{
        "python": "def solution(input):\\n    pass",
        "javascript": "function solution(input) {{\\n    // your code\\n}}"
    }}
}}

Make the problem interesting, clear, and at the appropriate difficulty level. Include at least 3 test cases. Return ONLY valid JSON."""
)

# Code Evaluation Prompt
CODE_EVALUATION_PROMPT = PromptTemplate(
    input_variables=["question", "user_code", "language"],
    template="""You are an expert code reviewer for technical interviews.

**Question:**
{question}

**User's Solution ({language}):**
```{language}
{user_code}
```

Analyze this code and provide:

1. **Correctness**: Does the logic solve the problem correctly?
2. **Time Complexity**: Big O notation for time
3. **Space Complexity**: Big O notation for space
4. **Code Quality**: Readability, naming, structure
5. **Bugs/Issues**: Any errors or edge cases missed
6. **Suggestions**: How to improve the code

Provide your response in the following JSON format:

{{
    "correctness_score": <0-100>,
    "time_complexity": "O(...)",
    "space_complexity": "O(...)",
    "code_quality_score": <0-100>,
    "bugs": ["bug 1", "bug 2"],
    "suggestions": ["suggestion 1", "suggestion 2"],
    "overall_feedback": "comprehensive feedback paragraph",
    "overall_score": <0-100>
}}

Be constructive and educational in your feedback."""
)

# Test Case Evaluation Prompt
TEST_CASE_PROMPT = PromptTemplate(
    input_variables=["question", "user_code", "test_input", "expected_output", "language"],
    template="""You are a code execution simulator. Given the following code and test case, determine if the code would produce the correct output.

**Question:** {question}

**Code ({language}):**
```{language}
{user_code}
```

**Test Input:** {test_input}
**Expected Output:** {expected_output}

Analyze the code logic and determine:
1. What output this code would produce for the given input
2. Whether it matches the expected output
3. If not, what went wrong

Respond in JSON format:
{{
    "passed": true/false,
    "actual_output": "what the code would output",
    "explanation": "brief explanation of the result"
}}"""
)
