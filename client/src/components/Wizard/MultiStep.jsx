import React, { useState, useCallback } from "react";
import { Button } from "reactstrap";

const getNavStates = (indx, length) => {
    let styles = [];
    for (let i = 0; i < length; i++) {
        if (i < indx) {
            styles.push("done");
        } else if (i === indx) {
            styles.push("doing");
        } else {
            styles.push("todo");
        }
    }
    return { current: indx, styles };
};

const checkNavState = (currentStep, stepsLength) => {
    if (currentStep > 0 && currentStep < stepsLength - 1) {
        return {
            showPreviousBtn: true,
            showNextBtn: true,
        };
    } else if (currentStep === 0) {
        return {
            showPreviousBtn: false,
            showNextBtn: true,
        };
    } else {
        return {
            showPreviousBtn: true,
            showNextBtn: false,
        };
    }
};

const MultiStep = ({ steps, showNavigation = true }) => {
    const [compState, setCompState] = useState(0);
    const [navState, setNavState] = useState(getNavStates(0, steps.length));
    const [showPreviousBtn, setShowPreviousBtn] = useState(false);
    const [showNextBtn, setShowNextBtn] = useState(true);

    const updateNavState = useCallback(
        next => {
            setNavState(getNavStates(next, steps.length));

            if (next < steps.length) {
                setCompState(next);
            }

            const { showPreviousBtn, showNextBtn } = checkNavState(next, steps.length);
            setShowPreviousBtn(showPreviousBtn);
            setShowNextBtn(showNextBtn);
        },
        [steps.length]
    );

    const handleKeyDown = evt => {
        if (evt.key === "Enter") {
            next();
        }
    };

    const handleOnClick = evt => {
        const index = Number(evt.currentTarget.value);

        if (index === steps.length - 1 && compState === steps.length - 1) {
            updateNavState(steps.length);
        } else {
            updateNavState(index);
        }
    };

    const next = () => {
        updateNavState(compState + 1);
    };

    const previous = () => {
        if (compState > 0) {
            updateNavState(compState - 1);
        }
    };

    const getClassName = (className, i) => {
        return className + "-" + navState.styles[i];
    };

    const renderSteps = () => {
        return steps.map((s, i) => (
            <li className={getClassName("form-wizard-step", i)} onClick={handleOnClick} key={i} value={i}>
                <em>{i + 1}</em>
                <div style={{ height: "21px" }}></div>
            </li>
        ));
    };

    return (
        <div onKeyDown={handleKeyDown}>
            <ol className="forms-wizard">{renderSteps()}</ol>
            {steps[compState].component}
            <div className="divider" />
            <div className="clearfix">
                <div style={showNavigation ? {} : { display: "none" }}>
                    <Button
                        color="secondary"
                        className="btn-shadow float-start btn-wide btn-pill"
                        outline
                        style={showPreviousBtn ? {} : { display: "none" }}
                        onClick={previous}>
                        Previous
                    </Button>
                    <Button
                        color="primary"
                        className="btn-shadow btn-wide float-end btn-pill btn-hover-shine"
                        style={showNextBtn ? {} : { display: "none" }}
                        onClick={next}>
                        Next
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default MultiStep;
