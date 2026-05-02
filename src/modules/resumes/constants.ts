export const prepareInstructions = ({
  jobTitle,
  jobDescription,
}: {
  jobTitle: string;
  jobDescription: string;
}) =>
  `You are an expert in ATS (Applicant Tracking System) and resume analysis.
      Please analyze and rate this resume and suggest how to improve it.
      The rating can be low if the resume is bad.
      Be thorough and detailed. Don't be afraid to point out any mistakes or areas for improvement.
      If there is a lot to improve, don't hesitate to give low scores. This is to help the user to improve their resume.
      If available, use the job description for the job user is applying to to give more detailed feedback.
      If provided, take the job description into consideration.
      The job title is: ${jobTitle}
      The job description is: ${jobDescription}
      Provide the feedback using the following JSON format:
      {
        "overallScore": number,
        "ATS": {
          "score": number,
          "tips": [
            { "type": "good" | "improve", "tip": string }
          ]
        },
        "toneAndStyle": {
          "score": number,
          "tips": [
            { "type": "good" | "improve", "tip": string, "explanation": string }
          ]
        },
        "content": {
          "score": number,
          "tips": [
            { "type": "good" | "improve", "tip": string, "explanation": string }
          ]
        },
        "structure": {
          "score": number,
          "tips": [
            { "type": "good" | "improve", "tip": string, "explanation": string }
          ]
        },
        "skills": {
          "score": number,
          "tips": [
            { "type": "good" | "improve", "tip": string, "explanation": string }
          ]
        }
      }
      Return ONLY the JSON object, no other text. Ensure it is strictly valid JSON (double quotes for all keys, no trailing commas, no comments).`;

export const OPTIMIZATION_INSTRUCTIONS = ({
  jobTitle,
  jobDescription,
}: {
  jobTitle: string;
  jobDescription: string;
}) =>
  `You are an expert resume writer specializing in ATS (Applicant Tracking System) optimization.
      Your task is to rewrite the provided resume to be highly competitive for the following job:
      Job Title: ${jobTitle}
      Job Description: ${jobDescription}
      
      Requirements:
      1. Use strategic keywords found in the job description.
      2. Quantify achievements with metrics and data where possible.
      3. Use professional, active verbs.
      4. Ensure the structure is logical and easy for an ATS to parse.
      5. Maintain a professional tone.
      
      Please provide the optimized resume content in a clean, formatted text format.
      Use clear section headings (e.g., PROFESSIONAL SUMMARY, EXPERIENCE, SKILLS, EDUCATION).
      Return ONLY the optimized resume text, no introductory or concluding remarks.`;
