import React, { useState, useCallback, useMemo } from "react";
import { Modal, ModalHeader, ModalBody, Card, CardBody } from "reactstrap";
import MultiStep from "./MultiStep";
import Step1 from "../../DemoPages/Scammer/Steps/Step1";
import Step2 from "../../DemoPages/Scammer/Steps/Step2";
import Step3 from "../../DemoPages/Scammer/Steps/Step3";
import Step4 from "../../DemoPages/Scammer/Steps/Step4";
import Step5 from "../../DemoPages/Scammer/Steps/Step5";
import Step6 from "../../DemoPages/Scammer/Steps/Step6";

const initialFormData = {
    reportType: "",
    quote: "",
    name: "",
    uidFbs: [],
    uidInstagram: [],
    uidThreads: [],
    uidTwitter: [],
    uidTikTok: [],
    uidYoutube: [],
    uidGroupsFbs: [],
    phones: [],
    web: [],
    stkIds: [],
    nameVictim: [],
    phoneVictim: [],
    vtUidFbs: [],
    assetsUidFbs: [],
    assetsUidInstagram: [],
    assetsUidTwitter: [],
    assetsUidYoutube: [],
    assetsUidTikTok: [],
    assetsUidThreads: [],
    bmId: [],
    tkqcId: [],
    assetsScammed: "",
    files: [],
    note: "",
};

const convertToFormData = data => {
    const formData = new FormData();

    // Add simple fields
    formData.append("reportType", data.reportType);
    formData.append("quote", data.quote);
    formData.append("name", data.name);
    formData.append("note", data.note);
    formData.append("assetsScammed", data.assetsScammed);

    // Add array fields as JSON strings
    formData.append("uidFbs", JSON.stringify(data.uidFbs));
    formData.append("uidInstagram", JSON.stringify(data.uidInstagram));
    formData.append("uidThreads", JSON.stringify(data.uidThreads));
    formData.append("uidTwitter", JSON.stringify(data.uidTwitter));
    formData.append("uidTikTok", JSON.stringify(data.uidTikTok));
    formData.append("uidYoutube", JSON.stringify(data.uidYoutube));
    formData.append("uidGroupsFbs", JSON.stringify(data.uidGroupsFbs));
    formData.append("phones", JSON.stringify(data.phones));
    formData.append("web", JSON.stringify(data.web));
    formData.append("stkIds", JSON.stringify(data.stkIds));
    formData.append("nameVictim", JSON.stringify(data.nameVictim));
    formData.append("phoneVictim", JSON.stringify(data.phoneVictim));
    formData.append("vtUidFbs", JSON.stringify(data.vtUidFbs));
    formData.append("assetsUidFbs", JSON.stringify(data.assetsUidFbs));
    formData.append("assetsUidInstagram", JSON.stringify(data.assetsUidInstagram));
    formData.append("assetsUidTwitter", JSON.stringify(data.assetsUidTwitter));
    formData.append("assetsUidYoutube", JSON.stringify(data.assetsUidYoutube));
    formData.append("assetsUidTikTok", JSON.stringify(data.assetsUidTikTok));
    formData.append("assetsUidThreads", JSON.stringify(data.assetsUidThreads));
    formData.append("bmId", JSON.stringify(data.bmId));
    formData.append("tkqcId", JSON.stringify(data.tkqcId));

    // Add files - append actual File objects
    data.files.forEach(fileObj => {
        if (fileObj.file) {
            formData.append("files", fileObj.file);
        }
    });

    return formData;
};

const ScamReportWizard = ({ isOpen, toggle, onSubmit }) => {
    const [formData, setFormData] = useState(initialFormData);

    const updateFormData = useCallback((key, value) => {
        setFormData(prev => ({
            ...prev,
            [key]: value,
        }));
    }, []);

    const handleSubmit = useCallback(() => {
        const formDataToSend = convertToFormData(formData);
        if (onSubmit) {
            onSubmit(formDataToSend);
        }
    }, [formData, onSubmit]);

    const steps = useMemo(
        () => [
            {
                name: "Bạn là ai?",
                component: <Step1 formData={formData} updateFormData={updateFormData} />,
            },
            {
                name: "Thông tin scammer",
                component: <Step2 formData={formData} updateFormData={updateFormData} />,
            },
            {
                name: "Thông tin nạn nhân",
                component: <Step3 formData={formData} updateFormData={updateFormData} />,
            },
            {
                name: "Tài sản liên quan",
                component: <Step4 formData={formData} updateFormData={updateFormData} />,
            },
            {
                name: "Bằng chứng",
                component: <Step5 formData={formData} updateFormData={updateFormData} />,
            },
            {
                name: "Xác nhận",
                component: <Step6 formData={formData} onSubmit={handleSubmit} />,
            },
        ],
        [formData, updateFormData, handleSubmit]
    );

    return (
        <Modal isOpen={isOpen} toggle={toggle} size="xl">
            <ModalHeader toggle={toggle}>Báo cáo Scammer</ModalHeader>
            <ModalBody>
                <Card className="main-card mb-3">
                    <CardBody>
                        <MultiStep showNavigation={true} steps={steps} />
                    </CardBody>
                </Card>
            </ModalBody>
        </Modal>
    );
};

export default ScamReportWizard;
