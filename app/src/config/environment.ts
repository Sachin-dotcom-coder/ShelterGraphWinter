export const environment = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  cognitoUrl: process.env.EXPO_PUBLIC_COGNITO_AUTH_URL,
  cognitoClientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
  callback: "sheltergraph://auth/callback",
  logout: "sheltergraph://auth/logout",
};
