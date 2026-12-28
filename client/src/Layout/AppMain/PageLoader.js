import React from "react";
import Loader from "react-loaders";

const PageLoader = () => (
    <div className="loader-container">
        <div className="loader-container-inner">
            <div className="text-center">
                <Loader type="ball-grid-cy" />
            </div>
            <h6 className="mt-3">Please wait a minute ...</h6>
        </div>
    </div>
);

export default PageLoader;
