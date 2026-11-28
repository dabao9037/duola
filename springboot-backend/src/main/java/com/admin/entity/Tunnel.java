package com.admin.entity;

import java.io.Serializable;
import java.math.BigDecimal;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * <p>
 * 隧道实体类
 * </p>
 *
 * @author QAQ
 * @since 2025-06-03
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class Tunnel extends BaseEntity {

    private static final long serialVersionUID = 1L;

    /**
     * 隧道名称
     */
    private String name;

    /**
     * 入口节点ID
     */
    private Long inNodeId;

    // Null on pre-1.4.4 rows. Keep the primary id for existing clients.
    @com.fasterxml.jackson.annotation.JsonIgnore
    private String entryIds;

    public java.util.List<Long> getInNodeIds() {
        if (entryIds == null || entryIds.isEmpty()) return java.util.Collections.singletonList(inNodeId);
        return java.util.Arrays.stream(entryIds.split(",")).map(Long::valueOf).toList();
    }

    public static com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Tunnel> onEntry(Long id) {
        return new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Tunnel>()
                .and(q -> q.eq("in_node_id", id).or().apply("FIND_IN_SET({0}, entry_ids) > 0", id));
    }

    /**
     * 入口IP (兼容字段)
     */
    private String inIp;

    /**
     * 出口节点ID
     */
    private Long outNodeId;

    /**
     * 出口IP (兼容字段)
     */
    private String outIp;

    /**
     * 隧道类型（1-端口转发，2-隧道转发）
     */
    private Integer type;

    /**
     * 流量计算类型（1 单向计算上传。2 双向）
     */
    private int flow;

    /**
     * 协议类型
     */
    private String protocol;

    /**
     * 流量倍率
     */
    private BigDecimal trafficRatio;


    private String tcpListenAddr;

    private String udpListenAddr;

    private String interfaceName;
}
