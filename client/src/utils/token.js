// The login token lives in sessionStorage, so it is gone when the tab closes.
// Known limitation: any script injected into the page (XSS) could read it.
const KEY = 'messwise_token';

export const getToken = () => sessionStorage.getItem(KEY);
export const saveToken = (token) => sessionStorage.setItem(KEY, token);
export const clearToken = () => sessionStorage.removeItem(KEY);
