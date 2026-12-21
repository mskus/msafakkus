import type { InteractiveWidget, PageType } from "@/lib/db/types";

export interface LegalTemplateDefinition {
  id: string;
  label: string;
  defaultSlug: string;
  defaultTitle: string;
  pageType: PageType;
  interactiveWidget: InteractiveWidget;
  content: string;
}

export const LEGAL_TEMPLATES: LegalTemplateDefinition[] = [
  {
    id: "play_privacy",
    label: "Google Play Gizlilik Politikasi (TR)",
    defaultSlug: "privacy-policy",
    defaultTitle: "Gizlilik Politikasi",
    pageType: "privacy_policy",
    interactiveWidget: "none",
    content: `# {{PROJECT_NAME}} Gizlilik Politikasi

**Son Guncelleme:** {{TODAY}}  
**Uygulama / Paket Kimligi:** \`{{PACKAGE_ID}}\`  
**Gelistirici Iletisim:** {{CONTACT_EMAIL}}

## 1. Veri Toplama ve Kullanim Amaci
**{{PROJECT_NAME}}**, kullanicilarinin gizliligine oncelik verir. Uygulama icerisinde olusturdugunuz veriler varsayilan olarak yalnizca kendi cihazinizda islenir.

Uygulama kararliligini ve surum uyumlulugunu saglamak amaciyla yalnizca asagidaki teknik veriler islenebilir:
- Uygulama surum kodu ve cokme/hata kayitlari (crash stack trace)
- Cihaz modeli ve isletim sistemi surumu (ornegin Android surumu)
- Anonimlestirilmis tekil oturum anahtari

## 2. Ucuncu Taraf Paylasimi
Kisisel verileriniz ucuncu taraf reklam aglarina veya veri aracilarina satilmaz, kiralanmaz ve devredilmez.

## 3. Veri Saklama ve Silme Hakki
Uygulamayi cihazinizdan kaldirdiginizda yerel veriler tamamen silinir. Sunucu uzerindeki anonim oturum veya geri bildirim kayitlarinin kaldirilmasi icin **{{CONTACT_EMAIL}}** adresine yazabilir veya Hesap Silme sayfasini kullanabilirsiniz.`,
  },
  {
    id: "play_account_deletion",
    label: "Google Play Hesap ve Veri Silme Sayfasi (Zorunlu)",
    defaultSlug: "delete-account",
    defaultTitle: "Hesap ve Veri Silme Talebi",
    pageType: "account_deletion",
    interactiveWidget: "account_deletion_form",
    content: `# {{PROJECT_NAME}} — Hesap ve Veri Silme

Google Play Store Veri Guvenligi gereksinimleri dogrultusunda, **{{PROJECT_NAME}}** (\`{{PACKAGE_ID}}\`) uygulamasiyla iliskili tum hesap ve telemetri kayitlarinizin kalici olarak silinmesini talep edebilirsiniz.

## Silme Sureci
1. Asagidaki talep formuna uygulamada kullandiginiz hesap kimligini veya e-posta adresinizi girin.
2. Talebiniz dogrudan gelistirici gelen kutusuna iletilir ve durum takibine alinir.
3. Tum uzak kayitlariniz en gec **7 is gunu** icerisinde kalici olarak silinir.

**Alternatif Iletisim:** {{CONTACT_EMAIL}}`,
  },
  {
    id: "terms_eula",
    label: "Kullanim Sartlari ve Lisans Sozlesmesi (EULA)",
    defaultSlug: "terms",
    defaultTitle: "Kullanim Sartlari",
    pageType: "terms",
    interactiveWidget: "none",
    content: `# {{PROJECT_NAME}} Kullanim Sartlari

**Yururluk Tarihi:** {{TODAY}}  
**Paket / Proje:** \`{{PACKAGE_ID}}\`

## 1. Kabul
**{{PROJECT_NAME}}** yazilimini indirerek veya kullanarak bu kosullari kabul etmis sayilirsiniz.

## 2. Lisans ve Acik Kaynak
Uygulama ve kaynak kodlari, ilgili GitHub deposunda belirtilen lisans sartlari cercevesinde sunulmaktadir. Yazilim "oldugu gibi" saglanir.

## 3. Iletisim
Her turlu lisans veya kullanim sorusu icin: **{{CONTACT_EMAIL}}**`,
  },
  {
    id: "kvkk_aydinlatma",
    label: "KVKK Aydinlatma Metni (TR)",
    defaultSlug: "kvkk",
    defaultTitle: "KVKK Aydinlatma Metni",
    pageType: "kvkk",
    interactiveWidget: "none",
    content: `# KVKK Kapsaminda Aydinlatma Metni

6698 sayili Kisisel Verilerin Korunmasi Kanunu uyarinca, **{{PROJECT_NAME}}** kapsaminda paylastiginiz iletisim ve hata bildirim verileri yalnizca destek talebinizin sonuclandirilmasi amaciyla **{{CONTACT_EMAIL}}** sorumlulugunda islenir ve ucuncu taraflarla paylasilmaz.`,
  },
];

export function renderLegalTemplate(
  templateContent: string,
  vars: {
    projectName: string;
    packageId?: string;
    contactEmail: string;
    today?: string;
  }
): string {
  const today =
    vars.today ||
    new Date().toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  return templateContent
    .replaceAll("{{PROJECT_NAME}}", vars.projectName || "Uygulama")
    .replaceAll("{{PACKAGE_ID}}", vars.packageId || "belirtilmedi")
    .replaceAll("{{CONTACT_EMAIL}}", vars.contactEmail || "msafakkus@gmail.com")
    .replaceAll("{{TODAY}}", today);
}
