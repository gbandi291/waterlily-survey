import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";
import App from "./App";
import Survey from "./Survey";
import Review from "./Review";
import History from "./History"; // add this

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Survey /> },
      // inside createBrowserRouter([...])
{ path: "history", element: <History /> }, // add this alongside the other routes
      { path: "review/:id", element: <Review /> },
      
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);




