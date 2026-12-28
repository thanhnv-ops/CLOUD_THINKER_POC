// export const SERVER_URL = "https://mayman.tathanhan.vn";
// export const SERVER_URL = 'https://apidev.tathanhan.com'
// export const SERVER_URL = "http://localhost:3000";

const API_SERVER = process.env.REACT_APP_API_URL 
export const SERVER_URL = API_SERVER || 'https://mayman.tathanhan.vn'