import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface UiState {
  activeWorkspaceId: string | null;
  isSidebarCollapsed: boolean;
}

const initialState: UiState = {
  activeWorkspaceId: null,
  isSidebarCollapsed: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveWorkspaceId(state, action: PayloadAction<string | null>) {
      state.activeWorkspaceId = action.payload;
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.isSidebarCollapsed = action.payload;
    },
    toggleSidebarCollapsed(state) {
      state.isSidebarCollapsed = !state.isSidebarCollapsed;
    },
  },
});

export const { setActiveWorkspaceId, setSidebarCollapsed, toggleSidebarCollapsed } =
  uiSlice.actions;

export const uiReducer = uiSlice.reducer;
