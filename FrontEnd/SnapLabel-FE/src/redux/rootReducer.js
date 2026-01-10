import { combineReducers } from "redux";
import authReducer from "../feature/auth/authSlice"
const rootReducer = combineReducers({
  auth: authReducer
});

export default rootReducer;
