// Monaco Editor Configuration and Setup
let editor = null;
let currentLanguage = 'python';

// Language configurations
const LANGUAGE_CONFIG = {
    python: {
        monacoLang: 'python',
        defaultCode: '# Write your solution here\ndef solution():\n    pass\n',
        fileExtension: '.py'
    },
    javascript: {
        monacoLang: 'javascript',
        defaultCode: '// Write your solution here\nfunction solution() {\n    // your code\n}\n',
        fileExtension: '.js'
    }
};

/**
 * Initialize Monaco Editor
 */
function initializeEditor() {
    require.config({ 
        paths: { 
            vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' 
        } 
    });

    require(['vs/editor/editor.main'], function () {
        editor = monaco.editor.create(document.getElementById('code-editor'), {
            value: LANGUAGE_CONFIG[currentLanguage].defaultCode,
            language: LANGUAGE_CONFIG[currentLanguage].monacoLang,
            theme: 'vs-dark',
            fontSize: 14,
            fontFamily: "'Fira Code', 'Consolas', monospace",
            fontLigatures: true,
            minimap: {
                enabled: true
            },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            lineNumbers: 'on',
            renderWhitespace: 'selection',
            tabSize: 4,
            insertSpaces: true,
            wordWrap: 'on',
            bracketPairColorization: {
                enabled: true
            },
            suggestOnTriggerCharacters: true,
            quickSuggestions: true,
            snippetSuggestions: 'inline'
        });

        // Listen for content changes
        editor.onDidChangeModelContent(() => {
            updateSubmitButton();
        });

        console.log('✓ Monaco Editor initialized');
    });
}

/**
 * Change editor language
 */
function changeEditorLanguage(language) {
    if (!editor || !LANGUAGE_CONFIG[language]) return;
    
    currentLanguage = language;
    const config = LANGUAGE_CONFIG[language];
    
    // Update Monaco model language
    monaco.editor.setModelLanguage(editor.getModel(), config.monacoLang);
    
    console.log(`✓ Editor language changed to ${language}`);
}

/**
 * Get current code from editor
 */
function getEditorCode() {
    if (!editor) return '';
    return editor.getValue();
}

/**
 * Set code in editor
 */
function setEditorCode(code) {
    if (!editor) return;
    editor.setValue(code);
}

/**
 * Reset editor to starter code
 */
function resetEditorCode(starterCode = null) {
    if (!editor) return;
    
    const code = starterCode || LANGUAGE_CONFIG[currentLanguage].defaultCode;
    editor.setValue(code);
    
    console.log('✓ Editor code reset');
}

/**
 * Update submit button state
 */
function updateSubmitButton() {
    const submitBtn = document.getElementById('submit-btn');
    const code = getEditorCode().trim();
    
    if (code && code !== LANGUAGE_CONFIG[currentLanguage].defaultCode.trim()) {
        submitBtn.disabled = false;
    } else {
        submitBtn.disabled = true;
    }
}

/**
 * Get current language
 */
function getCurrentLanguage() {
    return currentLanguage;
}

/**
 * Format code in editor
 */
function formatEditorCode() {
    if (!editor) return;
    
    editor.getAction('editor.action.formatDocument').run();
    console.log('✓ Code formatted');
}

// Initialize editor when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeEditor);
} else {
    initializeEditor();
}
