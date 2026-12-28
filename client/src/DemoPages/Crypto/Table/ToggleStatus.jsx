import React, { useState } from "react";
import cx from "classnames";
import { toggleCrypto } from "../../../services/cryptoServce";

const ToggleStatus = ({ id, status }) => {
    const [isToggleOn, setIsToggleOn] = useState(status);

    const handleClick = async () => {
        setIsToggleOn(prevState => !prevState);
        await toggleCrypto(id);
    };

    return (
        <div className="switch has-switch mb-2 me-2" data-on-label="ON" data-off-label="OFF" onClick={handleClick}>
            <div
                className={cx("switch-animate", {
                    "switch-on": isToggleOn,
                    "switch-off": !isToggleOn,
                })}>
                <input type="checkbox" checked={isToggleOn} readOnly />
                <span className="switch-left bg-info">ON</span>
                <label>&nbsp;</label>
                <span className="switch-right bg-info">OFF</span>
            </div>
        </div>
    );
};

export default ToggleStatus;
