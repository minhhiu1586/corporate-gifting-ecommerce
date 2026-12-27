package vn.quatangviet.backend.service.design;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.mapper.DesignMapper;
import vn.quatangviet.backend.model.dto.design.CardTemplateResponse;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.repository.design.MauThiepRepository;

import java.util.List;

@Service
public class TemplateService {

    private final MauThiepRepository templates;
    private final DesignMapper mapper;

    public TemplateService(MauThiepRepository templates, DesignMapper mapper) {
        this.templates = templates;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<CardTemplateResponse> listTemplates(String dipLe, Boolean goiPremium) {
        boolean hasDipLe = dipLe != null && !dipLe.isBlank();
        List<MauThiep> found;
        if (hasDipLe && goiPremium != null) {
            found = templates.findByTrangThaiTrueAndDipLeIgnoreCaseAndGoiPremiumOrderByMaMauThiepAsc(
                    dipLe.trim(), goiPremium);
        } else if (hasDipLe) {
            found = templates.findByTrangThaiTrueAndDipLeIgnoreCaseOrderByMaMauThiepAsc(dipLe.trim());
        } else if (goiPremium != null) {
            found = templates.findByTrangThaiTrueAndGoiPremiumOrderByMaMauThiepAsc(goiPremium);
        } else {
            found = templates.findByTrangThaiTrueOrderByMaMauThiepAsc();
        }
        return found.stream().map(mapper::toTemplateResponse).toList();
    }
}
