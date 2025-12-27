// --- DOM Element References ---
const inputText = document.getElementById('inputText');
const summarizeBtn = document.getElementById('summarizeBtn');
const clearBtn = document.getElementById('clearBtn');
const loader = document.getElementById('loader');
const summaryOutputWrapper = document.getElementById('summaryOutputWrapper');
const summaryOutput = document.getElementById('summaryOutput');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');

// --- Event Listeners ---
summarizeBtn.addEventListener('click', handleSummarize);
clearBtn.addEventListener('click', handleClear);


async function handleSummarize() {
    const textToSummarize = inputText.value.trim();

    if (!textToSummarize) {
        showError('Please paste some text into the box before summarizing.');
        return;
    }

    // --- UI Updates: Show loading state ---
    hideError();
    summaryOutputWrapper.classList.add('hidden');
    summarizeBtn.disabled = true;
    summarizeBtn.classList.add('opacity-50', 'cursor-not-allowed');
    loader.classList.remove('hidden');

    try {
        // --- Call our OWN Node.js server, not TextRazor directly ---
        const response = await fetch('http://localhost:3000/summarize', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: textToSummarize }),
        });

        const result = await response.json();

        if (!response.ok) {
            // Display error message from the server
            throw new Error(result.error || 'An unknown error occurred.');
        }

        // --- Display Results ---
        summaryOutput.textContent = result.summary;
        summaryOutputWrapper.classList.remove('hidden');

    } catch (error) {
        console.error('API Call Failed:', error);
        showError(`Failed to summarize the text. ${error.message}`);
    } finally {
        // --- UI Updates: Hide loading state ---
        loader.classList.add('hidden');
        summarizeBtn.disabled = false;
        summarizeBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
}

function handleClear() {
    inputText.value = '';
    summaryOutput.textContent = '';
    summaryOutputWrapper.classList.add('hidden');
    hideError();
}

function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
}

function hideError() {
    errorMessage.classList.add('hidden');
}