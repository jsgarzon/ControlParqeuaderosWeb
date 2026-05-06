/*!
 * Punto de entrada de la aplicación - UrbanControl
 * Rutas: /login (público), /admin/* y /parqueaderos/* (protegidos con JWT), / redirige según sesión.
 */
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Switch, Redirect } from "react-router-dom";

import "bootstrap/dist/css/bootstrap.min.css";
import "./assets/css/animate.min.css";
import "./assets/scss/light-bootstrap-dashboard-react.scss?v=2.0.0";
import "./assets/css/demo.css";
import "./assets/css/sidebar-submenu-fix.css";
import "@fortawesome/fontawesome-free/css/all.min.css";

import AdminLayout from "layouts/Admin.js";
import Login from "views/Login.js";
import { isLoggedIn } from "config/auth";

/** Ruta que exige sesión; si no hay login redirige a /login. */
function PrivateRoute({ component: Component, ...rest }) {
  const loggedIn = isLoggedIn();
  return (
    <Route
      {...rest}
      render={(props) =>
        loggedIn ? (
          <Component {...props} />
        ) : (
          <Redirect to={{ pathname: "/login", state: { from: props.location } }} />
        )
      }
    />
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BrowserRouter>
    <Switch>
      <Route path="/login" component={Login} />
      <PrivateRoute path="/parqueaderos" component={AdminLayout} />
      <PrivateRoute path="/admin" component={AdminLayout} />
      <Route
        exact
        path="/"
        render={() =>
          isLoggedIn() ? (
            <Redirect to="/admin/dashboard" />
          ) : (
            <Redirect to="/login" />
          )
        }
      />
      <Redirect to="/login" />
    </Switch>
  </BrowserRouter>
);
