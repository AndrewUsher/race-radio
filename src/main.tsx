import { createRoot } from "react-dom/client";
import { Header, Home, Help } from "./Home";
createRoot(document.getElementById("root")!).render(
  <>
    <Header />
    <Home load={() => {}} />
    <Help />
  </>,
);
