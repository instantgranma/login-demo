"use strict";

// ==========================================
// 1. 設定
// Supabaseで作った関数のURLに書き換える。
// このURLは公開されてもよい。APIキーは絶対にここへ書かない。
// ==========================================
const FUNCTION_URL =
  "https://zdrhavcfmugeqnomrinv.supabase.co/functions/v1/send-notification";

// ==========================================
// 2. HTMLの部品を取り出す
// ==========================================
const form = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const messageInput = document.getElementById("test-message");
const usernameError = document.getElementById("username-error");
const messageError = document.getElementById("test-message-error");
const submitButton = document.getElementById("submit-button");
const formStatus = document.getElementById("form-status");

// ブラウザ標準の吹き出しを止め、自分で作ったエラー表示を使う
form.noValidate = true;

// ==========================================
// 3. 入力チェック
// 問題があればエラー文、なければ空文字を返す
// ==========================================
function checkUsername(value) {
  if (value === "") {
    return "ユーザー名を入力してください。";
  }
  // 半角英数字と _ が3〜20文字、という条件
  if (!/^[A-Za-z0-9_]{3,20}$/.test(value)) {
    return "半角英数字と _ を使って、3〜20文字で入力してください。";
  }
  return "";
}

function checkMessage(value) {
  if (value === "") {
    return "テスト用メッセージを入力してください。";
  }
  if (value.length > 100) {
    return "100文字以内で入力してください。";
  }
  return "";
}

// ==========================================
// 4. 画面の表示を変える
// ==========================================
function showFieldError(input, errorElement, text) {
  errorElement.textContent = text;
  input.setAttribute("aria-invalid", text === "" ? "false" : "true");
}

// type は "success" か "error"
function showStatus(text, type) {
  formStatus.textContent = text;
  formStatus.className = type ? `status status--${type}` : "status";
}

function setSending(isSending) {
  submitButton.disabled = isSending; // 送信中の二度押しを防ぐ
  submitButton.textContent = isSending ? "送信中…" : "送信する";
}

// サーバーの返事の番号を、わかりやすい文に置き換える
function getErrorText(statusCode) {
  if (statusCode === 400) {
    return "入力内容を確認してください。";
  }
  if (statusCode === 429) {
    return "送信回数の上限に達しました。時間をおいてからお試しください。";
  }
  return "送信できませんでした。時間をおいてからお試しください。";
}

// ==========================================
// 5. 送信ボタンが押されたときの処理
// ==========================================
async function handleSubmit(event) {
  event.preventDefault(); // ページの再読み込みを止める
  showStatus("", "");

  // trim() は前後の空白を取り除く
  const username = usernameInput.value.trim();
  const testMessage = messageInput.value.trim();

  const usernameProblem = checkUsername(username);
  const messageProblem = checkMessage(testMessage);
  showFieldError(usernameInput, usernameError, usernameProblem);
  showFieldError(messageInput, messageError, messageProblem);

  // 問題があれば、最初の間違いにカーソルを移して終わる
  if (usernameProblem !== "") {
    usernameInput.focus();
    return;
  }
  if (messageProblem !== "") {
    messageInput.focus();
    return;
  }

  if (FUNCTION_URL.includes("YOUR_PROJECT_REF")) {
    showStatus("送信先が未設定です。script.js の FUNCTION_URL を書き換えてください。", "error");
    return;
  }

  setSending(true);

  try {
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, testMessage }),
      signal: AbortSignal.timeout(15000), // 15秒待っても返事がなければ中止
    });

    if (response.ok) {
      showStatus("送信しました。メールを確認してください。", "success");
      form.reset();
    } else {
      showStatus(getErrorText(response.status), "error");
    }
  } catch (error) {
    // 通信が切れている、URLが違う、時間切れなど
    showStatus("通信できませんでした。接続を確認してください。", "error");
  } finally {
    // 成功しても失敗しても、最後にボタンを元に戻す
    setSending(false);
  }
}

form.addEventListener("submit", handleSubmit);

// 入力し直したら、その欄のエラーを消す
usernameInput.addEventListener("input", () => {
  showFieldError(usernameInput, usernameError, "");
});
messageInput.addEventListener("input", () => {
  showFieldError(messageInput, messageError, "");
});
