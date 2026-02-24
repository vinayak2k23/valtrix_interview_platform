import json
import random
import time
from langchain_groq import ChatGroq
from config import settings
from prompts import QUESTION_GENERATION_PROMPT

# Pool of diverse fallback questions used when AI generation fails
FALLBACK_QUESTIONS = [
    {
        "title": "Group Anagrams",
        "description": "Given an array of strings strs, group the anagrams together. You can return the answer in any order. An anagram is a word or phrase formed by rearranging the letters of a different word or phrase, using all the original letters exactly once.",
        "examples": [
            {"input": "strs = [\"eat\",\"tea\",\"tan\",\"ate\",\"nat\",\"bat\"]", "output": "[[\"bat\"],[\"nat\",\"tan\"],[\"ate\",\"eat\",\"tea\"]]", "explanation": "The strings \"eat\", \"tea\", \"ate\" are anagrams of each other."}
        ],
        "constraints": ["1 <= strs.length <= 10^4", "0 <= strs[i].length <= 100", "strs[i] consists of lowercase English letters"],
        "test_cases": [
            {"input": "[\"eat\",\"tea\",\"tan\",\"ate\",\"nat\",\"bat\"]", "expected_output": "[[\"bat\"],[\"nat\",\"tan\"],[\"ate\",\"eat\",\"tea\"]]", "hidden": False},
            {"input": "[\"\"]", "expected_output": "[[\"\"]]", "hidden": False},
            {"input": "[\"a\"]", "expected_output": "[[\"a\"]]", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef group_anagrams(strs: List[str]) -> List[List[str]]:\n    pass",
            "javascript": "function groupAnagrams(strs) {\n    // your code\n}"
        }
    },
    {
        "title": "Longest Consecutive Sequence",
        "description": "Given an unsorted array of integers nums, return the length of the longest consecutive elements sequence. You must write an algorithm that runs in O(n) time.",
        "examples": [
            {"input": "nums = [100,4,200,1,3,2]", "output": "4", "explanation": "The longest consecutive elements sequence is [1, 2, 3, 4]. Therefore its length is 4."}
        ],
        "constraints": ["0 <= nums.length <= 10^5", "-10^9 <= nums[i] <= 10^9"],
        "test_cases": [
            {"input": "[100,4,200,1,3,2]", "expected_output": "4", "hidden": False},
            {"input": "[0,3,7,2,5,8,4,6,0,1]", "expected_output": "9", "hidden": False},
            {"input": "[]", "expected_output": "0", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef longest_consecutive(nums: List[int]) -> int:\n    pass",
            "javascript": "function longestConsecutive(nums) {\n    // your code\n}"
        }
    },
    {
        "title": "Product of Array Except Self",
        "description": "Given an integer array nums, return an array answer such that answer[i] is equal to the product of all the elements of nums except nums[i]. The product of any prefix or suffix of nums is guaranteed to fit in a 32-bit integer. You must write an algorithm that runs in O(n) time and without using the division operation.",
        "examples": [
            {"input": "nums = [1,2,3,4]", "output": "[24,12,8,6]", "explanation": "For index 0: 2*3*4=24, for index 1: 1*3*4=12, etc."}
        ],
        "constraints": ["2 <= nums.length <= 10^5", "-30 <= nums[i] <= 30"],
        "test_cases": [
            {"input": "[1,2,3,4]", "expected_output": "[24,12,8,6]", "hidden": False},
            {"input": "[-1,1,0,-3,3]", "expected_output": "[0,0,9,0,0]", "hidden": False},
            {"input": "[2,3]", "expected_output": "[3,2]", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef product_except_self(nums: List[int]) -> List[int]:\n    pass",
            "javascript": "function productExceptSelf(nums) {\n    // your code\n}"
        }
    },
    {
        "title": "Valid Parentheses",
        "description": "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets, open brackets are closed in the correct order, and every close bracket has a corresponding open bracket.",
        "examples": [
            {"input": "s = \"()[]{}\"", "output": "true", "explanation": "All brackets are properly opened and closed."},
            {"input": "s = \"(]\"", "output": "false", "explanation": "Brackets don't match."}
        ],
        "constraints": ["1 <= s.length <= 10^4", "s consists of parentheses only '()[]{}'"],
        "test_cases": [
            {"input": "\"()[]{}\"", "expected_output": "true", "hidden": False},
            {"input": "\"(]\"", "expected_output": "false", "hidden": False},
            {"input": "\"([)]\"", "expected_output": "false", "hidden": True}
        ],
        "starter_code": {
            "python": "def is_valid(s: str) -> bool:\n    pass",
            "javascript": "function isValid(s) {\n    // your code\n}"
        }
    },
    {
        "title": "Maximum Subarray",
        "description": "Given an integer array nums, find the subarray with the largest sum, and return its sum. A subarray is a contiguous non-empty sequence of elements within an array.",
        "examples": [
            {"input": "nums = [-2,1,-3,4,-1,2,1,-5,4]", "output": "6", "explanation": "The subarray [4,-1,2,1] has the largest sum 6."}
        ],
        "constraints": ["1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"],
        "test_cases": [
            {"input": "[-2,1,-3,4,-1,2,1,-5,4]", "expected_output": "6", "hidden": False},
            {"input": "[1]", "expected_output": "1", "hidden": False},
            {"input": "[5,4,-1,7,8]", "expected_output": "23", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef max_subarray(nums: List[int]) -> int:\n    pass",
            "javascript": "function maxSubArray(nums) {\n    // your code\n}"
        }
    },
    {
        "title": "Climbing Stairs",
        "description": "You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?",
        "examples": [
            {"input": "n = 3", "output": "3", "explanation": "There are three ways: 1+1+1, 1+2, and 2+1."}
        ],
        "constraints": ["1 <= n <= 45"],
        "test_cases": [
            {"input": "3", "expected_output": "3", "hidden": False},
            {"input": "2", "expected_output": "2", "hidden": False},
            {"input": "10", "expected_output": "89", "hidden": True}
        ],
        "starter_code": {
            "python": "def climb_stairs(n: int) -> int:\n    pass",
            "javascript": "function climbStairs(n) {\n    // your code\n}"
        }
    },
    {
        "title": "Number of Islands",
        "description": "Given an m x n 2D binary grid which represents a map of '1's (land) and '0's (water), return the number of islands. An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.",
        "examples": [
            {"input": "grid = [[\"1\",\"1\",\"0\"],[\"0\",\"1\",\"0\"],[\"0\",\"0\",\"1\"]]", "output": "2", "explanation": "There are 2 separate islands in the grid."}
        ],
        "constraints": ["m == grid.length", "n == grid[i].length", "1 <= m, n <= 300"],
        "test_cases": [
            {"input": "[[\"1\",\"1\",\"0\"],[\"0\",\"1\",\"0\"],[\"0\",\"0\",\"1\"]]", "expected_output": "2", "hidden": False},
            {"input": "[[\"1\",\"1\",\"1\"],[\"0\",\"1\",\"0\"],[\"1\",\"1\",\"1\"]]", "expected_output": "1", "hidden": False},
            {"input": "[[\"0\",\"0\",\"0\"]]", "expected_output": "0", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef num_islands(grid: List[List[str]]) -> int:\n    pass",
            "javascript": "function numIslands(grid) {\n    // your code\n}"
        }
    },
    {
        "title": "Merge Intervals",
        "description": "Given an array of intervals where intervals[i] = [starti, endi], merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.",
        "examples": [
            {"input": "intervals = [[1,3],[2,6],[8,10],[15,18]]", "output": "[[1,6],[8,10],[15,18]]", "explanation": "Since intervals [1,3] and [2,6] overlap, merge them into [1,6]."}
        ],
        "constraints": ["1 <= intervals.length <= 10^4", "intervals[i].length == 2"],
        "test_cases": [
            {"input": "[[1,3],[2,6],[8,10],[15,18]]", "expected_output": "[[1,6],[8,10],[15,18]]", "hidden": False},
            {"input": "[[1,4],[4,5]]", "expected_output": "[[1,5]]", "hidden": False},
            {"input": "[[1,4],[2,3]]", "expected_output": "[[1,4]]", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef merge(intervals: List[List[int]]) -> List[List[int]]:\n    pass",
            "javascript": "function merge(intervals) {\n    // your code\n}"
        }
    },
    {
        "title": "Coin Change",
        "description": "You are given an integer array coins representing coins of different denominations and an integer amount representing a total amount of money. Return the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return -1.",
        "examples": [
            {"input": "coins = [1,5,11], amount = 15", "output": "3", "explanation": "5+5+5=15, so 3 coins needed."}
        ],
        "constraints": ["1 <= coins.length <= 12", "1 <= coins[i] <= 2^31 - 1", "0 <= amount <= 10^4"],
        "test_cases": [
            {"input": "coins=[1,5,11], amount=15", "expected_output": "3", "hidden": False},
            {"input": "coins=[2], amount=3", "expected_output": "-1", "hidden": False},
            {"input": "coins=[1], amount=0", "expected_output": "0", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef coin_change(coins: List[int], amount: int) -> int:\n    pass",
            "javascript": "function coinChange(coins, amount) {\n    // your code\n}"
        }
    },
    {
        "title": "Rotate Array",
        "description": "Given an integer array nums, rotate the array to the right by k steps, where k is non-negative. You must solve it in-place with O(1) extra space.",
        "examples": [
            {"input": "nums = [1,2,3,4,5,6,7], k = 3", "output": "[5,6,7,1,2,3,4]", "explanation": "Rotate right by 3 steps: [7,1,2,3,4,5,6] -> [6,7,1,2,3,4,5] -> [5,6,7,1,2,3,4]."}
        ],
        "constraints": ["1 <= nums.length <= 10^5", "-2^31 <= nums[i] <= 2^31 - 1", "0 <= k <= 10^5"],
        "test_cases": [
            {"input": "nums=[1,2,3,4,5,6,7], k=3", "expected_output": "[5,6,7,1,2,3,4]", "hidden": False},
            {"input": "nums=[-1,-100,3,99], k=2", "expected_output": "[3,99,-1,-100]", "hidden": False},
            {"input": "nums=[1,2], k=3", "expected_output": "[2,1]", "hidden": True}
        ],
        "starter_code": {
            "python": "from typing import List\n\ndef rotate(nums: List[int], k: int) -> None:\n    \"\"\"Do not return anything, modify nums in-place instead.\"\"\"\n    pass",
            "javascript": "function rotate(nums, k) {\n    // your code\n}"
        }
    }
]


class QuestionGenerator:
    """Generate coding questions using LangChain and Groq"""
    
    def __init__(self):
        self.llm = ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model=settings.MODEL_NAME,
            temperature=settings.TEMPERATURE,
            max_tokens=settings.MAX_TOKENS
        )
        self.chain = QUESTION_GENERATION_PROMPT | self.llm
        # Track recently used fallback indices to avoid repeats
        self._used_fallback_indices = []
    
    def generate_question(self, difficulty: str = "Medium", topic: str = "Arrays"):
        """
        Generate a coding question

        Args:
            difficulty: Easy, Medium, or Hard
            topic: Arrays, Strings, Trees, etc.

        Returns:
            dict: Generated question with all details
        """
        try:
            # Use a random seed so the AI produces a fresh question each call
            seed = random.randint(1000, 9999)

            response = self.chain.invoke({
                "difficulty": difficulty,
                "topic": topic,
                "seed": seed
            })
            
            content = response.content

            # Extract JSON from the response (handling markdown code blocks)
            if "```json" in content:
                json_str = content.split("```json")[1].split("```")[0].strip()
            elif "```" in content:
                json_str = content.split("```")[1].split("```")[0].strip()
            else:
                json_str = content.strip()
            
            question_data = json.loads(json_str)
            
            # Add metadata
            question_data["id"] = self._generate_question_id()

            # Ensure required fields are set
            question_data.setdefault("difficulty", difficulty)
            question_data.setdefault("topic", topic)

            return question_data
            
        except json.JSONDecodeError as e:
            print(f"JSON parsing error: {e}")
            print(f"Response content: {content}")
            return self._get_fallback_question(difficulty, topic)
        except Exception as e:
            print(f"Error generating question: {e}")
            return self._get_fallback_question(difficulty, topic)
    
    def _generate_question_id(self):
        """Generate a unique question ID"""
        return f"q_{int(time.time())}_{random.randint(100, 999)}"
    
    def _get_fallback_question(self, difficulty: str, topic: str):
        """Pick a random fallback question (avoiding recent repeats)"""
        available = [i for i in range(len(FALLBACK_QUESTIONS)) if i not in self._used_fallback_indices]
        
        # Reset tracking if all have been used
        if not available:
            self._used_fallback_indices = []
            available = list(range(len(FALLBACK_QUESTIONS)))
        
        idx = random.choice(available)
        self._used_fallback_indices.append(idx)
        
        # Keep only last 5 in history
        if len(self._used_fallback_indices) > 5:
            self._used_fallback_indices = self._used_fallback_indices[-5:]
        
        question = dict(FALLBACK_QUESTIONS[idx])
        question["id"] = self._generate_question_id()
        question["difficulty"] = difficulty
        question["topic"] = topic
        return question
