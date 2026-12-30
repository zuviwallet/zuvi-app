import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/shell.css";
import "./styles/wallet.css";
import "./styles/send.css";
import "./styles/swap.css";
import "./styles/account.css";
import "./styles/trade.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter><App /></BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
