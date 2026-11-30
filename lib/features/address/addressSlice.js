import { createSlice } from '@reduxjs/toolkit'

const addressSlice = createSlice({
    name: 'address',
    initialState: {
        list: [],
    },
    reducers: {
        addAddress: (state, action) => {
            state.list.unshift(action.payload)
        },
        setAddresses: (state, action) => {
            state.list = action.payload
        },
        clearAddresses: (state) => {
            state.list = []
        },
    }
})

export const { addAddress, setAddresses, clearAddresses } = addressSlice.actions

export default addressSlice.reducer