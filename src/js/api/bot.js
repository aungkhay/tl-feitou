import API from "../http";
const prefix = '/api';

export const GET_BOT_LIST = async () => {
    const res = await API.get(`${prefix}/ht/bot-list`)
    return res;
}

export const EDIT_BOT_LIST = async (data) => {
    const res = await API.post(`${prefix}/ht/edit-bot`,data)
    return res;
}