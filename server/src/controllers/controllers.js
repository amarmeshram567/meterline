import { APP_VERSION } from "../config/version.js";
import { getCatalog } from "../services/catalogService.js";
import { calculateReport } from "../services/calculationService.js";
import { toResultView } from "../services/resultView.js";
import { renderOgPng } from "../services/ogImage.js";
import { renderShareHtml } from "../services/shareHtml.js";
import { hashIp } from "../utils/ipHash.js";
import { notFound } from "../utils/errors.js";
import { SLUG_PATTERN } from "../validators/schemas.js";

/**
 * Thin HTTP adapters. Each controller reads validated input, calls one service,
 * and shapes the response. Business rules stay in services.
 */

export function createControllers({
  pool,
  reportService,
  leadService,
  aiService,
  alertService,
  ipHashSecret,
  appBaseUrl,
  publicApiUrl,
}) {
  return {
    async health(req, res) {
      try {
        await pool.query("SELECT 1");
        res.json({ status: "ok", version: APP_VERSION, database: "ok" });
      } catch {
        res.status(503).json({ status: "degraded", version: APP_VERSION, database: "unavailable" });
      }
    },

    catalog(req, res) {
      res.set("Cache-Control", "public, max-age=3600");
      res.json(getCatalog());
    },

    /** Stateless calculation for the results page. Nothing is stored. */
    calculate(req, res) {
      res.set("Cache-Control", "no-store");
      res.json(toResultView(calculateReport(req.body.lines)));
    },

    async createReport(req, res) {
      const created = await reportService.createReport(req.body);
      res.status(201).json(created);
    },

    async getReport(req, res) {
      const report = await reportService.getPublicReport(req.params.slug);
      res.set("Cache-Control", "no-store");
      res.json(report);
    },

    async getOgImage(req, res) {
      const report = await reportService.getPublicReport(req.params.slug);
      if (!report.totals) {
        throw notFound("This report has no preview image.");
      }
      res.set("Content-Type", "image/png");
      res.set("Cache-Control", "public, max-age=3600");
      res.send(renderOgPng(report));
    },

    /**
     * Server-rendered page for social crawlers. It is served from the API origin, so the
     * deployment must route /share/:slug here (see ARCHITECTURE.md, social previews).
     */
    async getShare(req, res) {
      if (!SLUG_PATTERN.test(req.params.slug)) {
        throw notFound("This report link is not valid.");
      }
      const report = await reportService.getPublicReport(req.params.slug);
      if (!report.totals) {
        throw notFound("This report has no preview.");
      }
      const reportUrl = `${appBaseUrl}/report/${req.params.slug}`;
      // Relative when no public API URL is set. Crawlers resolve it against this page's address.
      const imageUrl = `${publicApiUrl ?? ""}/api/reports/${req.params.slug}/og.png`;
      res.set("Content-Type", "text/html; charset=utf-8");
      res.set("Cache-Control", "public, max-age=300");
      res.send(renderShareHtml({ report, reportUrl, imageUrl }));
    },

    async createLead(req, res) {
      const result = await leadService.captureLead(req.params.slug, req.body);
      res.status(201).json(result);
    },

    async createAlert(req, res) {
      const result = await alertService.signUp(req.body);
      res.status(201).json(result);
    },

    async extractWorkload(req, res) {
      const extraction = await aiService.extract({
        text: req.body.text,
        ipHash: hashIp(req.ip, ipHashSecret),
        requestId: req.id,
      });
      res.json(extraction);
    },
  };
}
