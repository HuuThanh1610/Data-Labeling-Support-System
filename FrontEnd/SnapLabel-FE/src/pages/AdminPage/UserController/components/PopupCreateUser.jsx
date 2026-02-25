import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createUserRequest } from "../../../../feature/user/userSlice";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";

// Schema validation
const validationSchema = Yup.object({
  username: Yup.string()
    .required("Username là bắt buộc")
    .min(3, "Username phải có ít nhất 3 ký tự")
    .max(50, "Username không được quá 50 ký tự")
    .matches(/^[a-zA-Z0-9_]+$/, "Username chỉ chứa chữ, số và dấu gạch dưới"),
  email: Yup.string().required("Email là bắt buộc").email("Email không hợp lệ"),
  fullName: Yup.string()
    .required("Họ tên là bắt buộc")
    .min(2, "Họ tên phải có ít nhất 2 ký tự")
    .max(100, "Họ tên không được quá 100 ký tự"),
  password: Yup.string()
    .required("Mật khẩu là bắt buộc")
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự")
    .max(50, "Mật khẩu không được quá 50 ký tự"),
});

function PopupCreateUser({ isOpen, onClose, roles }) {
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.user);

  const initialValues = {
    username: "",
    email: "",
    fullName: "",
    password: "",
    roleId: roles[0]?.id ?? null,
  };

  const handleSubmit = (values, { resetForm }) => {
    dispatch(createUserRequest(values));
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Tạo tài khoản mới
            </h3>
            <p className="text-xs text-slate-500">
              Admin tạo tài khoản cho annotator / reviewer / manager.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800"
          >
            ✕
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
          enableReinitialize
        >
          {({ isSubmitting, errors, touched, setFieldValue }) => (
            <Form className="flex flex-col gap-4 px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Username <span className="text-rose-500">*</span>
                </label>
                <Field
                  name="username"
                  type="text"
                  placeholder="Nhập username"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.username && touched.username
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="username"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Email <span className="text-rose-500">*</span>
                </label>
                <Field
                  name="email"
                  type="email"
                  placeholder="Nhập email"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.email && touched.email
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="email"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Họ tên <span className="text-rose-500">*</span>
                </label>
                <Field
                  name="fullName"
                  type="text"
                  placeholder="Nhập họ tên đầy đủ"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.fullName && touched.fullName
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="fullName"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Mật khẩu <span className="text-rose-500">*</span>
                </label>
                <Field
                  name="password"
                  type="password"
                  placeholder="Nhập mật khẩu tạm"
                  className={`rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                    errors.password && touched.password
                      ? "border-rose-300 focus:ring-rose-400"
                      : "border-slate-200 focus:ring-indigo-400"
                  }`}
                />
                <ErrorMessage
                  name="password"
                  component="div"
                  className="text-xs text-rose-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Role <span className="text-rose-500">*</span>
                </label>
                <Field
                  as="select"
                  name="roleId"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-50"
                  disabled={loading || !roles.length}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Field>
              </div>

              {error && (
                <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading || isSubmitting}
                  className={`flex-1 rounded-xl px-4 py-2 font-semibold text-white transition ${
                    loading || isSubmitting
                      ? "bg-indigo-300 cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                >
                  Tạo tài khoản
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2 font-semibold border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                >
                  Hủy
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}

export default PopupCreateUser;
