package vn.quatangviet.backend.model.entity;

import vn.quatangviet.backend.model.dto.checkout.CheckoutDraftData;

import java.util.List;

public record DraftSnapshot(CheckoutDraftData form, List<DraftCartItem> items) {
}
