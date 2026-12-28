import { configureStore } from "@reduxjs/toolkit";
import reducers from "../reducers";
import socketMiddleware from "../middlewares/socketMiddleware";

export default function configureAppStore() {
    return configureStore({
        reducer: {
            ...reducers,
        },
        middleware: getDefaultMiddleware => getDefaultMiddleware().concat(socketMiddleware),
    });
}
