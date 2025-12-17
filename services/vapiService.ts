// ---------------------------------------------------------
// VAPI API CONFIGURATION
// ---------------------------------------------------------
// CONSTANTS:
// API Key: 8f716ddd-01ba-4eb3-b2cb-0e808ae28bb0
// Agent ID: 1cbebdc0-0e21-4168-a36b-e089099caba8
//
// NOTE: In a real production application, do NOT store API keys 
// on the client-side (frontend). This code is for demonstration 
// purposes only. Move this logic to a secure backend server.
// ---------------------------------------------------------

const VAPI_API_KEY = '8f716ddd-01ba-4eb3-b2cb-0e808ae28bb0';
const VAPI_AGENT_ID = '1cbebdc0-0e21-4168-a36b-e089099caba8';
const VAPI_URL = 'https://api.vapi.ai/chat/completions'; 

class VapiService {
  /**
   * Sends user text to Vapi API and returns the assistant's response.
   */
  async generateResponse(userText: string): Promise<string> {
    if (!userText.trim()) return "";

    try {
      // Payload including agentId and user input as requested
      const payload = {
        agentId: VAPI_AGENT_ID,
        messages: [
          {
            role: "user",
            content: userText
          }
        ]
      };

      const response = await fetch(VAPI_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${VAPI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        console.error(`Vapi API Error: ${response.status} ${response.statusText}`);

        // Return specific, user-friendly messages based on HTTP status
        switch (response.status) {
          case 401:
          case 403:
            return "I'm having trouble authenticating. Please check the system configuration.";
          case 404:
            return "I couldn't find the specific AI agent configuration.";
          case 429:
            return "I'm receiving too many requests right now. Please give me a moment.";
          case 500:
          case 502:
          case 503:
          case 504:
            return "My servers are temporarily unavailable. Please try again later.";
          default:
            return `I encountered an unexpected issue (Status: ${response.status}). Please try again.`;
        }
      }

      const data = await response.json();

      // Parse response - assuming OpenAI-compatible format from Vapi
      let assistantMessage = "";
      
      if (data.choices && data.choices.length > 0 && data.choices[0].message) {
        assistantMessage = data.choices[0].message.content;
      } else if (data.text) {
        assistantMessage = data.text;
      } else {
        console.warn("Unexpected response format:", data);
        return "I received a response, but it was empty. Please try rephrasing your question.";
      }

      return assistantMessage;

    } catch (error: any) {
      console.error("Vapi Service Exception:", error);

      // Handle network-specific errors (fetch throws TypeError on DNS/offline issues)
      if (error instanceof TypeError || error.name === 'TypeError') {
         return "I can't connect to the internet right now. Please check your network connection.";
      }

      return "I'm having trouble processing your request internally. Please try again.";
    }
  }
}

export const vapiService = new VapiService();