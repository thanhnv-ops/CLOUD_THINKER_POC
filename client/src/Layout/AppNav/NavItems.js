export const MainNav = [
    {
        icon: "pe-7s-rocket",
        label: "Dashboards",
        content: [
            {
                label: "Thống kê chung",
                to: "/dashboards/general",
            },
            {
                label: "Thống kê theo nhân viên",
                to: "/dashboards/staff",
            },
        ],
    },
    {
        icon: "pe-7s-browser",
        label: "Giao dịch trung gian",
        content: [
            {
                label: "Tạo giao dịch trung gian",
                to: "/create-transaction",
            },
            {
                label: "Quản lý giao dịch trung gian",
                to: "/transactions",
            },
            {
                label: "Quản lý thanh khoản",
                to: "/bills",
            },
            {
                label: "Quản lý box",
                to: "/boxes",
            },
            {
                label: "Quản lý facebook user",
                to: "/customers",
            },
            {
                label: "Các câu trả lời nhanh",
                to: "/quick-reply",
            },
            {
                label: "Log giao dịch",
                to: "/logs",
            },
        ],
    },
    {
        icon: "pe-7s-users",
        label: "Phân quyền hệ thống",
        content: [
            {
                label: "Quản lý nhóm quyền",
                to: "/role",
            },
            {
                label: "Quản lý nhân viên",
                to: "/staff",
            },
            {
                label: "Quản lý quyền thao tác",
                to: "/permission",
            },
        ],
    },
    {
        icon: "pe-7s-settings",
        label: "Cấu hình hệ thống",
        content: [
            {
                label: "Cấu hình ngân hàng",
                to: "/config/bank-account",
            },
            {
                label: "Cấu hình ví tiền ảo",
                to: "/config/wallets",
            },
            {
                label: "Các loại tiền ảo",
                to: "/config/currencies",
            },
            {
                label: "Cấu hình ngân hàng",
                to: "/config/bank-account",
            },
            {
                label: "Cấu hình phí",
                to: "/config/fee",
            },
            {
                label: "Các câu trả lời nhanh",
                to: "/config/quick-answer",
            },
            {
                label: "Tags",
                to: "/config/tag",
            },
            {
                label: "Settings",
                to: "/config/setting",
            },
        ],
    },
];

export const DashboardNav = [
    {
        icon: "pe-7s-graph2",
        label: "Thống kê chung",
        to: "/dashboards/general",
    },
    {
        icon: "pe-7s-graph3",
        label: "Thống kê theo nhân viên",
        to: "/dashboards/staff",
    },
    {
        icon: "pe-7s-server",
        label: "Quản lý ca làm việc",
        to: "/workday",
    },
];

export const ManageNav = [
    {
        icon: "pe-7s-note",
        label: "Tạo giao dịch trung gian",
        to: "/create-transaction",
    },
    {
        icon: "pe-7s-cash",
        label: "Quản lý giao dịch trung gian",
        to: "/transactions",
    },
    {
        icon: "pe-7s-news-paper",
        label: "Quản lý thanh khoản",
        to: "/bills",
    },
    {
        icon: "pe-7s-box1",
        label: "Quản lý box",
        to: "/boxes",
    },
];

export const InfoNav = [
    {
        icon: "pe-7s-id",
        label: "Quản lý facebook user",
        to: "/customers",
    },
    {
        icon: "pe-7s-id",
        label: "Tạo nhanh GD",
        to: "/messenger",
    },
    {
        icon: "pe-7s-notebook",
        label: "Các câu trả lời nhanh",
        to: "/quick-reply",
    },
    {
        icon: "pe-7s-note2",
        label: "Log giao dịch",
        to: "/logs",
    },
    {
        icon: "pe-7s-user",
        label: "Báo cáo scammer",
        to: "/scammer",
    },
];

export const CryptoManageNav = [
    {
        icon: "pe-7s-note",
        label: "Tạo giao dịch crypto",
        to: "/create-crypto-transaction",
    },
    {
        icon: "pe-7s-cash",
        label: "Quản lý giao dịch crypto",
        to: "/crypto-transactions",
    },
    {
        icon: "pe-7s-news-paper",
        label: "Quản lý thanh khoản crypto",
        to: "/crypto-bills",
    },
    {
        icon: "pe-7s-box1",
        label: "Quản lý box crypto",
        to: "/crypto-boxes",
    },
];

export const SettingNav = [
    {
        icon: "pe-7s-users",
        label: "Phân quyền hệ thống",
        content: [
            {
                label: "Quản lý nhóm quyền",
                to: "/role",
            },
            {
                label: "Quản lý nhân viên",
                to: "/staff",
            },
            {
                label: "Quản lý quyền thao tác",
                to: "/permission",
            },
        ],
    },
    {
        icon: "pe-7s-settings",
        label: "Cấu hình hệ thống",
        content: [
            {
                label: "Cấu hình GDTG",
                content: [
                    {
                        label: "Cấu hình phí",
                        to: "/config/fee",
                    },
                    {
                        label: "Cấu hình ngân hàng",
                        to: "/config/bank-account",
                    },
                ],
            },
            {
                label: "Cấu hình crypto",
                content: [
                    {
                        label: "Cấu hình phí crypto",
                        to: "/config/crypto-fee",
                    },
                    {
                        label: "Các loại crypto",
                        to: "/config/currencies",
                    },
                    {
                        label: "Cấu hình ví crypto",
                        to: "/config/wallets",
                    },
                ],
            },
            {
                label: "Khác",
                content: [
                    {
                        label: "Các câu trả lời nhanh",
                        to: "/config/quick-answer",
                    },
                    {
                        label: "Tags",
                        to: "/config/tag",
                    },
                    {
                        label: "Settings",
                        to: "/config/setting",
                    },
                ],
            },
        ],
    },
];

export const antiScammerNav = [
    {
        icon: "pe-7s-hammer",
        label: "Quản lý scam",
        content: [
            {
                label: "Scammer",
                to: "/anti-scammer/scammer",
            },
            {
                label: "BM",
                to: "/anti-scammer/bm",
            },
            {
                label: "Facebook",
                to: "/anti-scammer/fb",
            },
            {
                label: "Số điện thoại",
                to: "/anti-scammer/phone",
            },
            {
                label: "Tài khoản ngân hàng",
                to: "/anti-scammer/stk",
            },
            {
                label: "Tài khoản quảng cáo",
                to: "/anti-scammer/tkqc",
            },
            {
                label: "Web",
                to: "/anti-scammer/web",
            },
            {
                label: "White List",
                to: "/anti-scammer/white-list",
            },
        ],
    },
];
