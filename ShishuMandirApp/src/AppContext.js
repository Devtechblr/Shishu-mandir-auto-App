import { createContext, useContext } from 'react';

// me, setMe, toast(text), confirm({title, text, yes, danger}) -> Promise<boolean>, login(token), logout()
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
