import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./styles-refresh.css";
import "./styles-classic.css"; // Classic theme layer — remove this line to restore the previous look

ReactDOM.createRoot(document.getElementById("root")).render(
  <App />
);
