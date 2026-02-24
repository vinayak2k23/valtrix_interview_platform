import json
from langchain_groq import ChatGroq
from config import settings
from prompts import CODE_EVALUATION_PROMPT, TEST_CASE_PROMPT

class CodeEvaluator:
    """Evaluate submitted code using AI analysis"""
    
    def __init__(self):
        self.llm = ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model=settings.MODEL_NAME,
            temperature=0.3,  # Lower temperature for more consistent evaluation
            max_tokens=settings.MAX_TOKENS
        )
    
    def evaluate_code(self, question_data: dict, user_code: str, language: str = "python"):
        """
        Evaluate user's code submission
        
        Args:
            question_data: The question details
            user_code: User's submitted code
            language: Programming language
            
        Returns:
            dict: Evaluation results with score and feedback
        """
        try:
            # First, run test cases
            test_results = self.run_test_cases(
                question_data,
                user_code,
                language
            )
            
            # Then get detailed AI feedback
            ai_feedback = self.get_ai_feedback(
                question_data,
                user_code,
                language
            )
            
            # Combine results
            return {
                "test_results": test_results,
                "ai_feedback": ai_feedback,
                "final_score": self._calculate_final_score(test_results, ai_feedback)
            }
            
        except Exception as e:
            print(f"Error evaluating code: {e}")
            return {
                "error": str(e),
                "test_results": {"passed": 0, "total": 0, "details": []},
                "ai_feedback": {"overall_feedback": "Error during evaluation"},
                "final_score": 0
            }
    
    def run_test_cases(self, question_data: dict, user_code: str, language: str):
        """Run all test cases using AI simulation"""
        test_cases = question_data.get("test_cases", [])
        results = []
        passed_count = 0
        
        for idx, test_case in enumerate(test_cases):
            try:
                # Create prompt for this test case
                prompt = TEST_CASE_PROMPT.format(
                    question=question_data.get("description", ""),
                    user_code=user_code,
                    test_input=test_case.get("input", ""),
                    expected_output=test_case.get("expected_output", ""),
                    language=language
                )
                
                # Get AI evaluation
                response = self.llm.invoke(prompt)
                content = response.content
                
                # Parse response
                if "```json" in content:
                    json_str = content.split("```json")[1].split("```")[0].strip()
                elif "```" in content:
                    json_str = content.split("```")[1].split("```")[0].strip()
                else:
                    json_str = content.strip()
                
                result = json.loads(json_str)
                result["test_number"] = idx + 1
                result["hidden"] = test_case.get("hidden", False)
                
                if result.get("passed", False):
                    passed_count += 1
                
                results.append(result)
                
            except Exception as e:
                print(f"Error evaluating test case {idx}: {e}")
                results.append({
                    "test_number": idx + 1,
                    "passed": False,
                    "error": str(e),
                    "hidden": test_case.get("hidden", False)
                })
        
        return {
            "passed": passed_count,
            "total": len(test_cases),
            "details": results,
            "percentage": (passed_count / len(test_cases) * 100) if test_cases else 0
        }
    
    def get_ai_feedback(self, question_data: dict, user_code: str, language: str):
        """Get detailed AI feedback on code quality"""
        try:
            # Create evaluation prompt
            prompt = CODE_EVALUATION_PROMPT.format(
                question=question_data.get("description", ""),
                user_code=user_code,
                language=language
            )
            
            # Get AI evaluation
            response = self.llm.invoke(prompt)
            content = response.content
            
            # Parse response
            if "```json" in content:
                json_str = content.split("```json")[1].split("```")[0].strip()
            elif "```" in content:
                json_str = content.split("```")[1].split("```")[0].strip()
            else:
                json_str = content.strip()
            
            feedback = json.loads(json_str)
            return feedback
            
        except Exception as e:
            print(f"Error getting AI feedback: {e}")
            return {
                "correctness_score": 50,
                "code_quality_score": 50,
                "overall_score": 50,
                "overall_feedback": "Unable to generate detailed feedback at this time.",
                "bugs": [],
                "suggestions": ["Please try submitting again."]
            }
    
    def _calculate_final_score(self, test_results: dict, ai_feedback: dict):
        """Calculate final score combining test results and AI feedback"""
        # 60% weight on test cases, 40% on AI evaluation
        test_score = test_results.get("percentage", 0)
        ai_score = ai_feedback.get("overall_score", 50)
        
        final_score = (test_score * 0.6) + (ai_score * 0.4)
        return round(final_score, 2)
