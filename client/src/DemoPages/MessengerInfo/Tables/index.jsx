import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Card, CardFooter, CardHeader, Table } from "reactstrap";
import { useEffect } from "react";
import SweetAlert from "react-bootstrap-sweetalert";
import { fetchMessengerInfo } from "../../../services/getInfoService";
import AvatarImage from "../../../components/Image";
import Select from "react-select";

const MessengerInfoTable = () => {
    const [loading, setLoading] = useState(false);

    const [error, setError] = useState({
        status: false,
        message: "",
    });

    const [groups, setGroups] = useState([]);
    const [limit, setLimit] = useState(10);
    const [facebookId, setFacebookId] = useState("100003277523201");

    const getMessengerInfo = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetchMessengerInfo(limit, facebookId);
            console.log(response);
            setGroups(response.data);
        } catch (error) {
            setError({
                status: true,
                message: error,
            });
            console.log(error);
        } finally {
            setLoading(false);
        }
    }, [limit, facebookId]);

    useEffect(() => {
        getMessengerInfo();
    }, [getMessengerInfo]);

    return (
        <Card className="main-card mb-3">
            {loading ? (
                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                    <Loader type="ball-spin-fade-loader" />
                </div>
            ) : (
                <>
                    <CardHeader className="mt-2">
                        <div style={{ minWidth: "150px" }}>
                            <Select
                                value={[
                                    { value: "100003277523201", label: "Tạ Thanh An" },
                                    { value: "100004703820246", label: "Tạ An" },
                                ].find(option => option.value === facebookId)}
                                onChange={selected => {
                                    setFacebookId(selected.value);
                                }}
                                options={[
                                    { value: "100003277523201", label: "Tạ Thanh An" },
                                    { value: "100004703820246", label: "Tạ An" },
                                ]}
                                placeholder="Chọn user"
                            />
                        </div>
                    </CardHeader>
                    <Table responsive hover striped borderless className="align-middle mb-0">
                        <thead>
                            <tr>
                                <th className="text-center">Messenger ID</th>
                                <th className="text-center">Senders</th>
                                <th className="text-center">#</th>
                            </tr>
                        </thead>
                        <tbody>
                            {groups.map(item => (
                                <tr>
                                    <td className="text-center text-muted">{item.messengerId}</td>
                                    <td className="text-muted">
                                        {item.senders.map(sender => (
                                            <div
                                                class="inline-flex items-center justify-center"
                                                style={{
                                                    display: "inline-flex",
                                                    gap: "5px",
                                                    width: "200px",
                                                    marginRight: "5px",
                                                    alignItems: "center",
                                                    justifyContent: "flex-start",
                                                }}>
                                                <a href={`https://www.facebook.com/${sender.facebookId}`} target="_blank" rel="noreferrer">
                                                    <AvatarImage
                                                        src={sender.avatar}
                                                        alt={sender.nameCustomer}
                                                        style={{ width: "50px", height: "50px", borderRadius: "50%" }}
                                                        facebookId={sender.facebookId}
                                                    />
                                                </a>

                                                <p className="m-0 fw-bold">{sender.nameCustomer}</p>
                                            </div>
                                        ))}
                                    </td>
                                    <td className="text-center">
                                        <a
                                            className="btn btn-sm btn-primary me-1 mb-1"
                                            href={`/create-transaction?messengerId=${[...item.messengerId].filter(ch => /\d/.test(ch)).join("")}`}>
                                            Tạo GDTG
                                        </a>
                                        <a
                                            className="btn btn-sm btn-info me-1 mb-1"
                                            href={`/create-crypto-transaction?messengerId=${[...item.messengerId]
                                                .filter(ch => /\d/.test(ch))
                                                .join("")}`}>
                                            Tạo GDTG crypto
                                        </a>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                    <CardFooter className="d-block text-center">
                        <button className="btn btn-sm btn-primary me-1 mb-1" onClick={() => setLimit(limit + 10)}>
                            Load more
                        </button>
                    </CardFooter>
                </>
            )}

            <SweetAlert title={error.message} show={error.status} type="error" onConfirm={() => setError({ status: false, message: "" })} />
        </Card>
    );
};

export default MessengerInfoTable;
