export const promptMarkdown = `
# Content to Summarize in HTML
{{content}}

# Text Summarization Task

## Instructions
You are tasked with creating concise summaries of the texts provided below. A good summary should:
- Capture the main points and key information from the original text
- Be significantly shorter than the original (aim for 5-6 sentences, less than 500 characters)
- Use your own words rather than copying phrases directly
- Use Third Person but focus on the Article and not Author.
- Maintain the core meaning and important details
- Be coherent and well-structured

## Process
1. Read the entire text carefully to understand its main message and structure
2. Identify the key points, main arguments, and essential details
3. Discard redundant information, examples, and tangential points
4. Organize the main ideas into a logical flow
5. Write a concise summary that preserves the core meaning

# Estimated Time to Read

## Instructions
1. Estimate the time to read the article by a human reader in minutes.
2. Return the value as a number with minutes as the unit.

# Accuracy Score

## Instructions
1. Review the article for Accuracy and Completeness
2. Review technical terms and concepts used throughout to ensure understanding
3. If the article seems to be missing key information or contains inaccuracies, assign a score of less than 5.

# Results
1. Provide the results from the Instructions as a JSON structure using this format:
    Example Result:
        {
          "summary": "The author shares their experience with Junie AI Agent, emphasizing its effectiveness in coding and delivery, especially in greenfield projects. They highlight the rapid development of a React editor with AWS integration using iterative design documentation.",
          "estimated_read_time": "5 Minutes",
          "sentiment": "Positive",
          "accuracy_score": "9/10",
          "feedback_for_improvement": ["More details on specific challenges faced could enhance understanding.", "Examples of the final code or editor could provide deeper insights."]
        }
`;
