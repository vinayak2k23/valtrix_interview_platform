// Main Application Logic
const API_BASE_URL = 'http://localhost:8000/api';

// State management
let currentQuestion = null;
let isEvaluating = false;

// DOM Elements
const elements = {
    generateBtn: document.getElementById('generate-btn'),
    submitBtn: document.getElementById('submit-btn'),
    resetCodeBtn: document.getElementById('reset-code-btn'),
    closeResultsBtn: document.getElementById('close-results-btn'),
    difficultySelect: document.getElementById('difficulty-select'),
    topicSelect: document.getElementById('topic-select'),
    languageSelect: document.getElementById('language-select'),
    questionTitle: document.getElementById('question-title'),
    questionBadges: document.getElementById('question-badges'),
    questionContent: document.getElementById('question-content'),
    resultsPanel: document.getElementById('results-panel'),
    resultsContent: document.getElementById('results-content'),
    statusMessage: document.getElementById('status-message'),
    loading: document.getElementById('loading'),
    loadingMessage: document.getElementById('loading-message')
};

/**
 * Initialize event listeners
 */
function initializeEventListeners() {
    elements.generateBtn.addEventListener('click', handleGenerateQuestion);
    elements.submitBtn.addEventListener('click', handleSubmitCode);
    elements.resetCodeBtn.addEventListener('click', handleResetCode);
    elements.closeResultsBtn.addEventListener('click', hideResults);
    elements.languageSelect.addEventListener('change', handleLanguageChange);
}

/**
 * Handle question generation
 */
async function handleGenerateQuestion() {
    const difficulty = elements.difficultySelect.value;
    const topic = elements.topicSelect.value;

    showLoading('Generating your coding question...');
    elements.generateBtn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/generate-question`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ difficulty, topic })
        });

        if (!response.ok) {
            throw new Error('Failed to generate question');
        }

        const data = await response.json();
        currentQuestion = data.question;

        displayQuestion(currentQuestion);
        hideResults();

        // Set starter code if available
        const starterCode = currentQuestion.starter_code?.[getCurrentLanguage()];
        if (starterCode) {
            resetEditorCode(starterCode);
        }

        elements.statusMessage.textContent = 'Ready to code! Submit when you\'re done.';
        updateSubmitButton();

        // ── Start proctoring ──
        if (typeof Proctor !== 'undefined') {
            Proctor.startProctoring();
        }

        console.log('✓ Question generated successfully');

    } catch (error) {
        console.error('Error generating question:', error);
        showError('Failed to generate question. Please check if the backend server is running.');
    } finally {
        hideLoading();
        elements.generateBtn.disabled = false;
    }
}

/**
 * Handle code submission
 */
async function handleSubmitCode() {
    if (!currentQuestion || isEvaluating) return;

    const code = getEditorCode().trim();
    if (!code) {
        showError('Please write some code before submitting.');
        return;
    }

    isEvaluating = true;
    showLoading('Evaluating your code with AI...');
    elements.submitBtn.disabled = true;
    elements.statusMessage.textContent = 'Evaluating...';

    try {
        const response = await fetch(`${API_BASE_URL}/submit-code`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                question_id: currentQuestion.id,
                question_data: currentQuestion,
                code: code,
                language: getCurrentLanguage()
            })
        });

        if (!response.ok) {
            throw new Error('Failed to evaluate code');
        }

        const data = await response.json();

        // ── Stop proctoring, grab report ──
        let proctoringReport = null;
        if (typeof Proctor !== 'undefined') {
            proctoringReport = Proctor.getProctoringReport();
            Proctor.stopProctoring();
        }

        displayResults(data.evaluation, proctoringReport);

        elements.statusMessage.textContent = 'Evaluation complete!';

        console.log('✓ Code evaluated successfully');

    } catch (error) {
        console.error('Error evaluating code:', error);
        showError('Failed to evaluate code. Please try again.');
        elements.statusMessage.textContent = '';
    } finally {
        hideLoading();
        isEvaluating = false;
        updateSubmitButton();
    }
}

/**
 * Handle code reset
 */
function handleResetCode() {
    if (!currentQuestion) {
        resetEditorCode();
        return;
    }

    const starterCode = currentQuestion.starter_code?.[getCurrentLanguage()];
    resetEditorCode(starterCode);
    elements.statusMessage.textContent = 'Code reset to starter template.';
}

/**
 * Handle language change
 */
function handleLanguageChange(event) {
    const newLanguage = event.target.value;
    changeEditorLanguage(newLanguage);

    // Update starter code if question exists
    if (currentQuestion) {
        const starterCode = currentQuestion.starter_code?.[newLanguage];
        if (starterCode) {
            resetEditorCode(starterCode);
        }
    }

    elements.statusMessage.textContent = `Language changed to ${newLanguage}.`;
}

/**
 * Display question in UI
 */
function displayQuestion(question) {
    // Update title
    elements.questionTitle.innerHTML = `<span>${question.title}</span>`;

    // Update badges
    const difficultyClass = question.difficulty.toLowerCase();
    elements.questionBadges.innerHTML = `
        <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
            <span class="difficulty-badge difficulty-${difficultyClass}">${question.difficulty}</span>
            <span class="topic-badge">${question.topic}</span>
        </div>
    `;

    // Build content
    let contentHTML = `
        <div class="section fade-in">
            <h3 class="section-title">Description</h3>
            <div class="section-content">${question.description}</div>
        </div>
    `;

    // Add examples
    if (question.examples && question.examples.length > 0) {
        contentHTML += `
            <div class="section fade-in">
                <h3 class="section-title">Examples</h3>
        `;

        question.examples.forEach((example, idx) => {
            contentHTML += `
                <div class="example">
                    <strong>Example ${idx + 1}:</strong><br>
                    <pre><strong>Input:</strong> ${escapeHtml(example.input)}</pre>
                    <pre><strong>Output:</strong> ${escapeHtml(example.output)}</pre>
                    ${example.explanation ? `<div class="section-content"><strong>Explanation:</strong> ${example.explanation}</div>` : ''}
                </div>
            `;
        });

        contentHTML += `</div>`;
    }

    // Add constraints
    if (question.constraints && question.constraints.length > 0) {
        contentHTML += `
            <div class="section fade-in">
                <h3 class="section-title">Constraints</h3>
                <ul class="constraints-list">
                    ${question.constraints.map(c => `<li>${escapeHtml(c)}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    elements.questionContent.innerHTML = contentHTML;
}

/**
 * Display evaluation results
 */
function displayResults(evaluation, proctoringReport = null) {
    const testResults = evaluation.test_results;
    const aiFeedback = evaluation.ai_feedback;
    const finalScore = evaluation.final_score;

    let resultsHTML = `
        <div class="score-display fade-in">
            <div class="score-value">${finalScore.toFixed(0)}/100</div>
            <div class="score-label">Overall Score</div>
        </div>
    `;

    // ── Proctoring Report ──
    if (proctoringReport) {
        const { tabSwitches, faceOutCount, suspicionLevel } = proctoringReport;
        const total = tabSwitches + faceOutCount;
        const barWidth = Math.min(100, (total / 10) * 100);
        resultsHTML += `
            <div class="proctor-report fade-in">
                <div class="proctor-report-title">
                    🛡️ Proctoring Report
                </div>
                <div class="proctor-report-grid">
                    <div class="proctor-report-stat">
                        <div class="stat-value" style="color: #f59e0b">${tabSwitches}</div>
                        <div class="stat-label">Tab Switches</div>
                    </div>
                    <div class="proctor-report-stat">
                        <div class="stat-value" style="color: #ef4444">${faceOutCount}</div>
                        <div class="stat-label">Face-Out Events</div>
                    </div>
                    <div class="proctor-report-stat">
                        <div class="stat-value" style="color: ${suspicionLevel.color}">${suspicionLevel.icon}</div>
                        <div class="stat-label">${suspicionLevel.label}</div>
                    </div>
                </div>
                <div style="font-size:0.78rem; color: var(--text-tertiary); margin-top: 0.25rem;">
                    Suspicion level based on ${total} total violation${total !== 1 ? 's' : ''} detected during the session.
                </div>
            </div>
        `;
    }

    // Test Results
    if (testResults && testResults.details) {
        resultsHTML += `
            <div class="test-results fade-in">
                <h3 class="section-title">Test Cases</h3>
                <div class="section-content" style="margin-bottom: 1rem;">
                    Passed ${testResults.passed} out of ${testResults.total} test cases 
                    (${testResults.percentage.toFixed(0)}%)
                </div>
        `;

        testResults.details.forEach(test => {
            if (!test.hidden) {
                const statusClass = test.passed ? 'passed' : 'failed';
                const statusText = test.passed ? 'Passed' : 'Failed';

                resultsHTML += `
                    <div class="test-case ${statusClass}">
                        <div class="test-case-header">
                            <span>Test Case ${test.test_number}</span>
                            <div class="test-status">
                                <span class="status-icon ${statusClass}"></span>
                                <span>${statusText}</span>
                            </div>
                        </div>
                        ${test.explanation ? `<div class="section-content">${escapeHtml(test.explanation)}</div>` : ''}
                    </div>
                `;
            }
        });

        resultsHTML += `</div>`;
    }

    // AI Feedback
    if (aiFeedback) {
        resultsHTML += `
            <div class="feedback-section fade-in">
                <h3 class="feedback-title">AI Feedback</h3>
                
                ${aiFeedback.overall_feedback ? `
                    <div class="feedback-item">
                        <div class="feedback-label">Overall Assessment</div>
                        <div class="feedback-value">${escapeHtml(aiFeedback.overall_feedback)}</div>
                    </div>
                ` : ''}
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                    ${aiFeedback.time_complexity ? `
                        <div class="feedback-item">
                            <div class="feedback-label">Time Complexity</div>
                            <div class="feedback-value">${escapeHtml(aiFeedback.time_complexity)}</div>
                        </div>
                    ` : ''}
                    
                    ${aiFeedback.space_complexity ? `
                        <div class="feedback-item">
                            <div class="feedback-label">Space Complexity</div>
                            <div class="feedback-value">${escapeHtml(aiFeedback.space_complexity)}</div>
                        </div>
                    ` : ''}
                </div>
                
                ${aiFeedback.suggestions && aiFeedback.suggestions.length > 0 ? `
                    <div class="feedback-item">
                        <div class="feedback-label">Suggestions for Improvement</div>
                        <ul class="suggestions-list">
                            ${aiFeedback.suggestions.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
                
                ${aiFeedback.bugs && aiFeedback.bugs.length > 0 ? `
                    <div class="feedback-item">
                        <div class="feedback-label">Issues Found</div>
                        <ul class="suggestions-list">
                            ${aiFeedback.bugs.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
            </div>
        `;
    }

    elements.resultsContent.innerHTML = resultsHTML;
    showResults();
}

/**
 * Show/hide results panel
 */
function showResults() {
    elements.resultsPanel.classList.add('visible');
}

function hideResults() {
    elements.resultsPanel.classList.remove('visible');
}

/**
 * Show/hide loading overlay
 */
function showLoading(message = 'Loading...') {
    elements.loadingMessage.textContent = message;
    elements.loading.classList.add('visible');
}

function hideLoading() {
    elements.loading.classList.remove('visible');
}

/**
 * Show error message
 */
function showError(message) {
    alert(message); // Simple alert for now; can be replaced with a toast notification
    console.error(message);
}

/**
 * Utility: Escape HTML
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeEventListeners);
} else {
    initializeEventListeners();
}

console.log('✓ Application initialized');
