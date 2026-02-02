import { all, fork } from "redux-saga/effects";
import { watchAuth } from "../feature/auth/authSaga";
import { watchUser } from "../feature/user/userSaga";
import { watchProject } from "../feature/project/projectSaga";

// Root Saga — nơi gom tất cả saga con lại
export default function* rootSaga() {
  yield all([fork(watchAuth), fork(watchUser), fork(watchProject)]);
}
