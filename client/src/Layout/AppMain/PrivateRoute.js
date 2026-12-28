import React from "react";
import { Route, Redirect } from "react-router-dom";

const PrivateRoute = ({ component: Component, isAuth, ...rest }) => (
    <Route {...rest} render={props => (isAuth ? <Component {...props} /> : <Redirect to="/login" />)} />
);

export const AdminRoute = ({ component: Component, isAuth, isAdmin, ...rest }) => (
    <Route {...rest} render={props => (isAuth && isAdmin ? <Component {...props} /> : <Redirect to="/login" />)} />
);

export default PrivateRoute;
