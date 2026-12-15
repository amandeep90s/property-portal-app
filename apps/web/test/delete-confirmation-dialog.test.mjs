import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../src/components/delete-confirmation-dialog.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const element = (type, props) => ({ type, props });
const testModule = { exports: {} };
runInNewContext(compiled, {
  module: testModule,
  exports: testModule.exports,
  require: (name) => {
    if (name === "react/jsx-runtime") return { jsx: element, jsxs: element };
    if (name === "next-intl") return { useTranslations: () => (key) => key };
    if (name === "@/components/ui/alert" || name === "@/components/ui/alert-dialog") {
      return new Proxy({}, { get: (_, key) => key });
    }
    throw new Error(`Unexpected dependency: ${name}`);
  },
});
const { DeleteConfirmationDialog } = testModule.exports;

function find(node, type) {
  if (!node || typeof node !== "object") return undefined;
  if (node.type === type) return node;
  const children = node.props?.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const result = find(child, type);
    if (result) return result;
  }
}

test("confirmation runs only when the confirm control is pressed", () => {
  let confirmed = 0;
  const changes = [];
  const dialog = DeleteConfirmationDialog({
    open: true,
    description: "Remove this item?",
    pending: false,
    onConfirm: () => {
      confirmed++;
    },
    onOpenChange: (open) => changes.push(open),
  });
  assert.equal(confirmed, 0);
  assert.equal(find(dialog, "AlertDialogDescription").props.children, "Remove this item?");
  dialog.props.onOpenChange(false);
  assert.deepEqual(changes, [false]);
  assert.equal(confirmed, 0);
  find(dialog, "AlertDialogAction").props.onClick();
  assert.equal(confirmed, 1);
});

test("pending confirmation cannot be dismissed or submitted again, and errors remain visible", () => {
  let changes = 0;
  const dialog = DeleteConfirmationDialog({
    open: true,
    description: "Remove this item?",
    pending: true,
    error: "Try again",
    onConfirm: () => {},
    onOpenChange: () => {
      changes++;
    },
  });
  dialog.props.onOpenChange(false);
  assert.equal(changes, 0);
  assert.equal(find(dialog, "AlertDialogCancel").props.disabled, true);
  assert.equal(find(dialog, "AlertDialogAction").props.disabled, true);
  assert.equal(find(dialog, "AlertDescription").props.children, "Try again");
});
