import { Fragment } from "react";

import LoginBoxed from "./LoginBoxed/";

const UserPages = ({ match }) => (
    <Fragment>
        <div className="app-container">
            <LoginBoxed />
        </div>
    </Fragment>
);

export default UserPages;
