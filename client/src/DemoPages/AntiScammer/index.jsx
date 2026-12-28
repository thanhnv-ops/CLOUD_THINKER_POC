import React, { Fragment } from "react";
import { Route } from "react-router-dom";

// Layout
import AppHeader from "../../Layout/AppHeader";
import AppSidebar from "../../Layout/AppSidebar";

import Bm from "./Bm";
import Fb from "./Fb";
import Phone from "./Phone";
import Stk from "./Stk";
import Tkqc from "./Tkqc";
import Web from "./Web";
import Customer from "./WhiteList";

const AntiScammer = ({ url }) => (
    <Fragment>
        <AppHeader />
        <div className="app-main">
            <AppSidebar />
            <div className="app-main__outer">
                <div className="app-main__inner">
                    <Route exact path={`${url}/bm`} component={Bm} />
                    <Route exact path={`${url}/fb`} component={Fb} />
                    <Route exact path={`${url}/phone`} component={Phone} />
                    <Route exact path={`${url}/stk`} component={Stk} />
                    <Route exact path={`${url}/tkqc`} component={Tkqc} />
                    <Route exact path={`${url}/web`} component={Web} />
                    <Route exact path={`${url}/white-list`} component={Customer} />
                </div>
            </div>
        </div>
    </Fragment>
);

export default AntiScammer;
