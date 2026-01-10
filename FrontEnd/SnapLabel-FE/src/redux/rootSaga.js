import { all, fork } from "redux-saga/effects";
import { watchAuth } from "../feature/auth/authSaga";
// Root Saga — nơi gom tất cả saga con lại
export default function* rootSaga() {
  yield all([
    fork(watchAuth)
  ]);
}
