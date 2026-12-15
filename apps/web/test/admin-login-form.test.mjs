import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(
  new URL("../src/features/admin-auth/components/admin-login-form.tsx", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function setup() {
  const states = [];
  const mutations = [];
  const calls = [];
  const values = { email: "admin@example.com", password: "test-password", code: "" };
  let stateIndex = 0;
  let mutationIndex = 0;
  const form = {
    control: {},
    handleSubmit: (submit) => () => submit({ ...values }),
    clearErrors: () => {},
    reset: () => {
      Object.assign(values, { email: "", password: "", code: "" });
    },
  };
  const element = (type, props) => ({ type, props });
  const testModule = { exports: {} };
  runInNewContext(compiled, {
    module: testModule,
    exports: testModule.exports,
    require: (name) => {
      if (name === "react/jsx-runtime") return { jsx: element, jsxs: element, Fragment: "Fragment" };
      if (name === "react")
        return {
          useEffect: () => {},
          useState: (initial) => {
            const index = stateIndex++;
            if (!(index in states)) states[index] = initial;
            return [
              states[index],
              (value) => {
                states[index] = value;
              },
            ];
          },
        };
      if (name === "next-intl") return { useTranslations: () => (key) => key };
      if (name === "next/navigation") return { useRouter: () => ({}) };
      if (name === "react-hook-form") return { useForm: () => form };
      if (name === "@tanstack/react-query")
        return {
          useMutation: (options) => {
            const index = mutationIndex++;
            mutations[index] ??= {
              reset: () => {},
              mutate: (input) => {
                calls.push({ index, input });
              },
            };
            mutations[index].options = options;
            return mutations[index];
          },
        };
      if (name === "@repo/api-client") return { ApiClientError: class extends Error {} };
      if (name === "@repo/contracts") {
        const schema = { safeParse: (input) => ({ success: true, data: input }) };
        return { adminLoginSchema: schema, loginSchema: schema };
      }
      if (name.endsWith("/admin-auth-api")) return { adminAuthApi: {} };
      if (name.startsWith("@/") || name === "next/link") {
        return new Proxy({}, { get: (_, key) => key });
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return {
    mutations,
    calls,
    values,
    render: () => {
      stateIndex = 0;
      mutationIndex = 0;
      return testModule.exports.AdminLoginForm();
    },
  };
}

function find(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (predicate(node)) return node;
  const children = node.props?.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const result = find(child, predicate);
    if (result) return result;
  }
}

const field = (tree, name) => find(tree, (node) => node.props?.name === name);
const button = (tree, label) => find(tree, (node) => node.type === "Button" && node.props.children === label);

test("credentials stay visible until the code request succeeds, then only OTP is shown", () => {
  const app = setup();
  let tree = app.render();
  assert.ok(field(tree, "email"));
  assert.ok(field(tree, "password"));
  assert.equal(field(tree, "code"), undefined);
  find(tree, (node) => node.type === "form").props.onSubmit();
  assert.equal(app.calls[0].index, 1);
  app.mutations[1].error = new Error("Code request failed");
  app.mutations[1].isError = true;
  tree = app.render();
  assert.ok(field(tree, "email"));
  assert.ok(field(tree, "password"));
  assert.equal(field(tree, "code"), undefined);
  app.mutations[1].error = null;
  app.mutations[1].isError = false;
  app.mutations[1].options.onSuccess(undefined, app.calls[0].input);
  tree = app.render();
  assert.equal(field(tree, "email"), undefined);
  assert.equal(field(tree, "password"), undefined);
  assert.ok(field(tree, "code"));
  assert.equal(app.values.email, "");
  assert.equal(app.values.password, "");
});

test("OTP resend and sign-in use submitted credentials, and changing credentials restores empty fields", () => {
  const app = setup();
  let tree = app.render();
  find(tree, (node) => node.type === "form").props.onSubmit();
  const credentials = app.calls[0].input;
  app.mutations[1].options.onSuccess(undefined, credentials);
  app.calls.length = 0;
  tree = app.render();
  button(tree, "resendCode").props.onClick();
  assert.equal(app.calls[0].index, 1);
  assert.equal(app.calls[0].input.email, credentials.email);
  assert.equal(app.calls[0].input.password, credentials.password);
  app.mutations[1].options.onSuccess(undefined, app.calls[0].input);
  tree = app.render();
  app.values.code = "123456";
  find(tree, (node) => node.type === "form").props.onSubmit();
  assert.equal(app.calls[1].index, 0);
  assert.equal(app.calls[1].input.email, credentials.email);
  assert.equal(app.calls[1].input.password, credentials.password);
  assert.equal(app.calls[1].input.code, "123456");
  button(tree, "changeCredentials").props.onClick();
  tree = app.render();
  assert.ok(field(tree, "email"));
  assert.ok(field(tree, "password"));
  assert.equal(field(tree, "code"), undefined);
  assert.equal(app.values.code, "");
  assert.equal(app.values.email, "");
  assert.equal(app.values.password, "");
});
