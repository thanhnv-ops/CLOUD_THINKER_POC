import React, { Component } from "react";
import { Modal, ModalHeader, ModalBody, Card, CardBody } from "reactstrap";
import Step1 from "./Steps/Step1";
import Step2 from "./Steps/Step2";
import Step3 from "./Steps/Step3";
import Step4 from "./Steps/Step4";
import Step5 from "./Steps/Step5";
import Step6 from "./Steps/Step6";
import MultiStep from "../Wizard";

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
    vtUidTikTok: [],
    vtUidYoutube: [],
    vtUidInstagram: [],
    vtUidTwitter: [],
    vtUidThreads: [],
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
class ScamReportWizard extends Component {
    constructor(props) {
        super(props);
        this.state = {
            formData: initialFormData,
        };
    }

    updateFormData = (key, value) => {
        this.setState(prevState => ({
            formData: {
                ...prevState.formData,
                [key]: value,
            },
        }));
    };

    convertToFormData = data => {
        const formData = new FormData();

        // Add simple fields
        formData.append("reportType", data.reportType);
        formData.append("quote", data.quote);
        formData.append("note", data.note);
        formData.append("assetsScammed", data.assetsScammed);

        const name = [data.name];

        Array.from(name).forEach(uid => {
            formData.append("name", uid);
        });

        // Add array fields as JSON strings
        Array.from(data.uidFbs).forEach(uid => {
            formData.append("uidFbs", uid);
        });
        Array.from(data.uidInstagram).forEach(uid => {
            formData.append("uidInstagram", uid);
        });
        Array.from(data.uidThreads).forEach(uid => {
            formData.append("uidThreads", uid);
        });
        Array.from(data.uidTwitter).forEach(uid => {
            formData.append("uidTwitter", uid);
        });
        Array.from(data.uidTikTok).forEach(uid => {
            formData.append("uidTikTok", uid);
        });
        Array.from(data.uidYoutube).forEach(uid => {
            formData.append("uidYoutube", uid);
        });
        Array.from(data.uidGroupsFbs).forEach(uid => {
            formData.append("uidGroupsFbs", uid);
        });
        Array.from(data.phones).forEach(phone => {
            formData.append("phones", phone);
        });
        Array.from(data.web).forEach(web => {
            formData.append("web", web);
        });
        Array.from(data.stkIds).forEach(stk => {
            formData.append("stkIds", stk);
        });
        Array.from(data.nameVictim).forEach(name => {
            formData.append("nameVictim", name);
        });
        Array.from(data.phoneVictim).forEach(phone => {
            formData.append("phoneVictim", phone);
        });
        Array.from(data.vtUidFbs).forEach(uid => {
            formData.append("vtUidFbs", uid);
        });
        Array.from(data.vtUidTikTok).forEach(uid => {
            formData.append("vtUidTikTok", uid);
        });
        Array.from(data.vtUidYoutube).forEach(uid => {
            formData.append("vtUidYoutube", uid);
        });
        Array.from(data.vtUidInstagram).forEach(uid => {
            formData.append("vtUidInstagram", uid);
        });
        Array.from(data.vtUidTwitter).forEach(uid => {
            formData.append("vtUidTwitter", uid);
        });
        Array.from(data.vtUidThreads).forEach(uid => {
            formData.append("vtUidThreads", uid);
        });
        Array.from(data.assetsUidFbs).forEach(uid => {
            formData.append("assetsUidFbs", uid);
        });
        Array.from(data.assetsUidInstagram).forEach(uid => {
            formData.append("assetsUidInstagram", uid);
        });
        Array.from(data.assetsUidTwitter).forEach(uid => {
            formData.append("assetsUidTwitter", uid);
        });
        Array.from(data.assetsUidYoutube).forEach(uid => {
            formData.append("assetsUidYoutube", uid);
        });
        Array.from(data.assetsUidTikTok).forEach(uid => {
            formData.append("assetsUidTikTok", uid);
        });
        Array.from(data.assetsUidThreads).forEach(uid => {
            formData.append("assetsUidThreads", uid);
        });
        Array.from(data.bmId).forEach(id => {
            formData.append("bmId", id);
        });
        Array.from(data.tkqcId).forEach(id => {
            formData.append("tkqcId", id);
        });

        // Add files - append actual File objects
        data.files.forEach((fileObj, index) => {
            if (fileObj.file) {
                formData.append("files", fileObj.file);
            }
        });

        return formData;
    };

    handleSubmit = () => {
        const { onSubmit } = this.props;
        const { formData } = this.state;
        const formDataToSend = this.convertToFormData(formData);
        onSubmit(formDataToSend);
        this.setState({ formData: initialFormData });
    };

    render() {
        const { isOpen, toggle } = this.props;
        const { formData } = this.state;

        const steps = [
            {
                name: "Bạn là ai?",
                component: <Step1 formData={formData} updateFormData={this.updateFormData} />,
            },
            {
                name: "Thông tin scammer",
                component: <Step2 formData={formData} updateFormData={this.updateFormData} />,
            },
            {
                name: "Thông tin nạn nhân",
                component: <Step3 formData={formData} updateFormData={this.updateFormData} />,
            },
            {
                name: "Tài sản liên quan",
                component: <Step4 formData={formData} updateFormData={this.updateFormData} />,
            },
            {
                name: "Bằng chứng",
                component: <Step5 formData={formData} updateFormData={this.updateFormData} />,
            },
            {
                name: "Xác nhận",
                component: <Step6 formData={formData} onSubmit={this.handleSubmit} />,
            },
        ];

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
    }
}

export default ScamReportWizard;
