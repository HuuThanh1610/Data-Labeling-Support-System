import { combineReducers } from "redux";
import authReducer from "../feature/auth/authSlice";
import userReducer from "../feature/user/userSlice";
const rootReducer = combineReducers({
  auth: authReducer,
  user: userReducer,
});

export default rootReducer;
