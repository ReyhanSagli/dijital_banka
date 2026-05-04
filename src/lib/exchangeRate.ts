import axios from "axios";
import { query } from "./db";

interface ExchangeRate {
  currency_code: string;
  rate_to_try: number;
  updated_at: Date;
}

// TCMB Döviz Kurları API - today.xml
export async function fetchExchangeRatesFromTCMB(): Promise<ExchangeRate[]> {
  try {
    console.log("TCMB'den kur çekiliyor...");
    
    const response = await axios.get("https://www.tcmb.gov.tr/kurlar/today.xml", {
      headers: {
        'Accept': 'application/xml',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000
    });
    
    const xmlData = response.data;
    console.log("XML verisi alındı, uzunluk:", xmlData.length);
    
    const rates: ExchangeRate[] = [];
    
    // Tüm Currency etiketlerini bul - daha esnek regex
    const currencyPattern = /<Currency[^>]*CurrencyCode="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g;
    let match;
    
    while ((match = currencyPattern.exec(xmlData)) !== null) {
      const currencyCode = match[1];
      const currencyContent = match[2];
      
      // Sadece USD, EUR, GBP'yi al
      if (currencyCode === "USD" || currencyCode === "EUR" || currencyCode === "GBP") {
        // ForexBuying değerini bul (virgüllü olabilir)
        const forexMatch = currencyContent.match(/<ForexBuying>([^<]+)<\/ForexBuying>/);
        if (forexMatch) {
          let rateStr = forexMatch[1].trim();
          // Virgülü noktaya çevir (TCMB virgül kullanıyor)
          rateStr = rateStr.replace(',', '.');
          const rate = parseFloat(rateStr);
          
          if (!isNaN(rate) && rate > 0) {
            console.log(`${currencyCode} kuru: ${rate} TL`);
            rates.push({
              currency_code: currencyCode,
              rate_to_try: rate,
              updated_at: new Date()
            });
          }
        }
      }
    }
    
    console.log(`Toplam ${rates.length} kur çekildi`);
    return rates;
  } catch (error) {
    console.error("TCMB'den kur çekilemedi:", error);
    return [];
  }
}

// Alternatif: TCMB arşiv (bugünün tarihini kullan)
export async function fetchExchangeRatesFromTCMBArchive(): Promise<ExchangeRate[]> {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    // TCMB arşiv URL'si: https://www.tcmb.gov.tr/kurlar/202404/01042024.xml
    const url = `https://www.tcmb.gov.tr/kurlar/${year}${month}/${day}${month}${year}.xml`;
    
    console.log("TCMB arşivinden çekiliyor:", url);
    
    const response = await axios.get(url, {
      headers: {
        'Accept': 'application/xml',
        'User-Agent': 'Mozilla/5.0'
      },
      timeout: 15000
    });
    
    const xmlData = response.data;
    const rates: ExchangeRate[] = [];
    
    const currencyPattern = /<Currency[^>]*CurrencyCode="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g;
    let match;
    
    while ((match = currencyPattern.exec(xmlData)) !== null) {
      const currencyCode = match[1];
      const currencyContent = match[2];
      
      if (currencyCode === "USD" || currencyCode === "EUR" || currencyCode === "GBP") {
        const forexMatch = currencyContent.match(/<ForexBuying>([^<]+)<\/ForexBuying>/);
        if (forexMatch) {
          let rateStr = forexMatch[1].trim().replace(',', '.');
          const rate = parseFloat(rateStr);
          if (!isNaN(rate) && rate > 0) {
            rates.push({
              currency_code: currencyCode,
              rate_to_try: rate,
              updated_at: new Date()
            });
          }
        }
      }
    }
    
    return rates;
  } catch (error) {
    console.error("TCMB arşivinden kur çekilemedi:", error);
    return [];
  }
}

// Ana fonksiyon
export async function updateExchangeRates(): Promise<{ success: boolean; message: string }> {
  try {
    // Önce today.xml'den dene
    let rates = await fetchExchangeRatesFromTCMB();
    let source = "TCMB (güncel)";
    
    // Bugünün XML'i yoksa arşivden dene
    if (rates.length === 0) {
      rates = await fetchExchangeRatesFromTCMBArchive();
      source = "TCMB (arşiv)";
    }
    
    if (rates.length === 0) {
      return { success: false, message: "TCMB'den kur alınamadı. Lütfen daha sonra tekrar deneyin." };
    }
    
    // Veritabanını güncelle
    for (const rate of rates) {
      await query(
        `UPDATE currencies 
         SET exchange_rate = $1, last_updated_at = $2 
         WHERE currency_code = $3`,
        [rate.rate_to_try, rate.updated_at, rate.currency_code]
      );
    }
    
    const rateText = rates.map(r => `${r.currency_code}: ${r.rate_to_try.toFixed(4)}`).join(', ');
    
    return { 
      success: true, 
      message: `${rates.length} kur başarıyla güncellendi. (${source}) - ${rateText}` 
    };
  } catch (error) {
    console.error("Kur güncelleme hatası:", error);
    return { success: false, message: "Kur güncellenirken hata oluştu." };
  }
}