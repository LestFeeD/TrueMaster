package com.okli.request_service.service;

import com.itextpdf.barcodes.BarcodeQRCode;
import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.colors.DeviceGray;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.draw.SolidLine;
import com.itextpdf.kernel.pdf.xobject.PdfFormXObject;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.AreaBreakType;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.TextAlignment;
import com.okli.request_service.dto.client_dto.CustomerClientDto;
import com.okli.request_service.dto.document.ReceiptData;
import com.okli.request_service.dto.response.*;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PdfService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd.MM.yyyy");
    private final OrderService orderService;

    public PdfService(OrderService orderService) {
        this.orderService = orderService;
    }

    private PdfFont getRegularFont() throws IOException {
        try (InputStream is = getClass().getResourceAsStream("/fonts/timesnewromanpsmt.ttf")) {
            if (is == null) {
                throw new IOException("Font file not found: /fonts/timesnewromanpsmt.ttf");
            }
            byte[] fontBytes = is.readAllBytes();
            return PdfFontFactory.createFont(fontBytes, "Identity-H");
        }
    }

    private PdfFont getBoldFont() throws IOException {
        try (InputStream is = getClass().getResourceAsStream("/fonts/ofont.ru_Times New Roman.ttf")) {
            if (is == null) {
                throw new IOException("Font file not found: /fonts/ofont.ru_Times New Roman.ttf");
            }
            byte[] fontBytes = is.readAllBytes();
            return PdfFontFactory.createFont(fontBytes, "Identity-H");
        }
    }

    public byte[] generatePreviewForOrder(Long orderId, List<String> documentTypes) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(baos);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);
        OrderInfoResponseDto order = orderService.getOrderById(orderId);
        if (documentTypes.contains("receipt")) {
            generateSingleReceipt(document, toReceiptData(order));
            document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
        }
        if (documentTypes.contains("sticker")) {
            generateSticker(document, order);
            document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
        }
        if (documentTypes.contains("workAct")) {
            generateWorkAct(document, order);
            document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
        }
        if (documentTypes.contains("refusalAct")) {
            generateRefusalAct(document, order);
            document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
        }
        document.close();
        return baos.toByteArray();
    }

    public byte[] generateDocuments(List<Long> orderIds, List<String> documentTypes) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(out);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);

        int totalDocs = 0;
        for (Long orderId : orderIds) {
            OrderInfoResponseDto order = orderService.getOrderById(orderId);
            if (documentTypes.contains("receipt")) totalDocs++;
            if (documentTypes.contains("sticker")) totalDocs++;
            if (documentTypes.contains("workAct")) totalDocs++;
            if (documentTypes.contains("refusalAct")) totalDocs++;
        }

        int currentDoc = 0;
        for (Long orderId : orderIds) {
            OrderInfoResponseDto order = orderService.getOrderById(orderId);
            if (documentTypes.contains("receipt")) {
                generateSingleReceipt(document, toReceiptData(order));
                currentDoc++;
                if (currentDoc < totalDocs) document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
            }
            if (documentTypes.contains("sticker")) {
                generateSticker(document, order);
                currentDoc++;
                if (currentDoc < totalDocs) document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
            }
            if (documentTypes.contains("workAct")) {
                generateWorkAct(document, order);
                currentDoc++;
                if (currentDoc < totalDocs) document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
            }
            if (documentTypes.contains("refusalAct")) {
                generateRefusalAct(document, order);
                currentDoc++;
                if (currentDoc < totalDocs) document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
            }
        }

        document.close();
        return out.toByteArray();
    }

    public byte[] generateSingleDocument(Long orderId, String documentType) throws IOException {
        return switch (documentType) {
            case "receipt" -> generateSingleReceiptPdf(orderId);
            case "sticker" -> generateSingleStickerPdf(orderId);
            case "workAct" -> generateSingleWorkActPdf(orderId);
            case "refusalAct" -> generateSingleRefusalActPdf(orderId);
            default -> throw new IllegalArgumentException("Unknown document type: " + documentType);
        };
    }

    public byte[] generateSingleReceiptPdf(Long orderId) throws IOException {
        OrderInfoResponseDto order = orderService.getOrderById(orderId);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(baos);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);
        generateSingleReceipt(document, toReceiptData(order));
        document.close();
        return baos.toByteArray();
    }

    public byte[] generateSingleStickerPdf(Long orderId) throws IOException {
        OrderInfoResponseDto order = orderService.getOrderById(orderId);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(baos);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);
        generateSticker(document, order);
        document.close();
        return baos.toByteArray();
    }

    public byte[] generateSingleWorkActPdf(Long orderId) throws IOException {
        OrderInfoResponseDto order = orderService.getOrderById(orderId);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(baos);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);
        generateWorkAct(document, order);
        document.close();
        return baos.toByteArray();
    }

    public byte[] generateSingleRefusalActPdf(Long orderId) throws IOException {
        OrderInfoResponseDto order = orderService.getOrderById(orderId);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(baos);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);
        generateRefusalAct(document, order);
        document.close();
        return baos.toByteArray();
    }

    private void generateSticker(Document document, OrderInfoResponseDto order) throws IOException {
        // QR-код с номером заказа
        BarcodeQRCode qrCode = new BarcodeQRCode(order.numberOrder());
        PdfFormXObject qrObject = qrCode.createFormXObject(document.getPdfDocument());
        Image qrImage = new Image(qrObject).setWidth(100).setHeight(100);
        document.add(new Paragraph("Наклейка на корпус").setFontSize(12));
        document.add(qrImage);
        document.add(new Paragraph("Заказ №" + order.numberOrder()).setFontSize(10));
    }


    private void generateWorkAct(Document document, OrderInfoResponseDto order) throws IOException {
        CustomerClientDto client = order.customerClientDto();
        List<ModelResponseDto> models = order.modelDtoList();
        String equipment = models.isEmpty() ? "-" : models.get(0).nameModel();
        String serial = models.isEmpty() ? "-" : models.get(0).serialNumber();

        // Собираем отметки в строку
        String marks = order.marksOrder() == null ? "" : order.marksOrder().stream()
                .map(MarkOrderResponseDto::name)
                .collect(Collectors.joining(", "));
        if (marks.isEmpty()) marks = "-";

        PdfFont regularFont = getRegularFont();
        PdfFont boldFont = getBoldFont();

        // Шапка
        document.add(new Paragraph("Моя организация").setFont(boldFont).setFontSize(14).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph("89628858288").setFont(regularFont).setFontSize(10).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph("\n"));

        // Заголовок
        Paragraph title = new Paragraph(String.format("Акт выполненных работ №%s от %sг.",
                order.numberOrder(), order.dateOrder() != null ? order.dateOrder().format(DateTimeFormatter.ofPattern("dd.MM.yyyy")) : LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"))))
                .setFont(boldFont).setFontSize(12).setTextAlignment(TextAlignment.CENTER);
        document.add(title);
        document.add(new Paragraph("\n"));

        // Информация о заказчике – таблица с двумя колонками (как в квитанции)
        Table infoTable = new Table(UnitValue.createPercentArray(new float[]{30, 70}));
        infoTable.setWidth(UnitValue.createPercentValue(100));
        addInfoRow(infoTable, "Заказчик:", String.format("%s (КОД:%d)", client.name(), client.id()), regularFont);
        addInfoRow(infoTable, "Номер тел.:", client.phoneClient(), regularFont);
        addInfoRow(infoTable, "Оборудование:", equipment, regularFont);
        addInfoRow(infoTable, "Неисправность:", order.orderDescription(), regularFont);
        addInfoRow(infoTable, "Состояние:", order.productCondition(), regularFont);
        addInfoRow(infoTable, "Особые отметки:", marks, regularFont);
        document.add(infoTable);
        document.add(new Paragraph("\n"));

        // Исполнитель
        document.add(new Paragraph("Исполнитель: Моя организация").setFont(regularFont).setFontSize(10));
        document.add(new Paragraph("\n"));

        // Таблица работ
        document.add(new Paragraph("Выполненные работы:").setFont(boldFont).setFontSize(10));
        Table workTable = new Table(UnitValue.createPercentArray(new float[]{5, 40, 10, 10, 15, 20}));
        workTable.setWidth(UnitValue.createPercentValue(100));
        addTableHeader(workTable, new String[]{"№", "Наименование работы", "Ед.изм.", "Кол-во", "Цена", "Сумма"}, boldFont);
        int workIdx = 1;
        BigDecimal workTotal = BigDecimal.ZERO;
        for (WorkAllResponseDto work : order.workDtoList()) {
            BigDecimal amount = work.amount() != null ? work.amount() : BigDecimal.ZERO;
            workTotal = workTotal.add(amount);
            workTable.addCell(new Cell().add(new Paragraph(String.valueOf(workIdx++)).setFont(regularFont)));
            workTable.addCell(new Cell().add(new Paragraph(work.workTemplatesResponseDto().name()).setFont(regularFont)));
            workTable.addCell(new Cell().add(new Paragraph("раб.").setFont(regularFont)));
            workTable.addCell(new Cell().add(new Paragraph(String.valueOf(work.quantity())).setFont(regularFont)));
            workTable.addCell(new Cell().add(new Paragraph(work.price().toString()).setFont(regularFont)));
            workTable.addCell(new Cell().add(new Paragraph(amount.toString()).setFont(regularFont)));
        }
        document.add(workTable);
        document.add(new Paragraph(String.format("Итого по работам: %.2f", workTotal)).setFont(boldFont).setTextAlignment(TextAlignment.RIGHT));
        document.add(new Paragraph("\n"));

        // Таблица материалов
        document.add(new Paragraph("Использованные материалы:").setFont(boldFont).setFontSize(10));
        Table materialTable = new Table(UnitValue.createPercentArray(new float[]{5, 50, 10, 10, 15, 10}));
        materialTable.setWidth(UnitValue.createPercentValue(100));
        addTableHeader(materialTable, new String[]{"№", "Наименование деталей", "Ед.изм.", "Кол-во", "Цена", "Сумма"}, boldFont);
        int matIdx = 1;
        BigDecimal materialTotal = BigDecimal.ZERO;
        for (ProductMaterialAllResponseDto mat : order.productMaterialsDtoList()) {
            BigDecimal amount = mat.amount() != null ? mat.amount() : BigDecimal.ZERO;
            materialTotal = materialTotal.add(amount);
            materialTable.addCell(new Cell().add(new Paragraph(String.valueOf(matIdx++)).setFont(regularFont)));
            materialTable.addCell(new Cell().add(new Paragraph(mat.productClientDto().name()).setFont(regularFont)));
            materialTable.addCell(new Cell().add(new Paragraph(mat.productClientDto().unitMeasurement()).setFont(regularFont)));
            materialTable.addCell(new Cell().add(new Paragraph(String.valueOf(mat.quantity())).setFont(regularFont)));
            materialTable.addCell(new Cell().add(new Paragraph(mat.productClientDto().retailPrice().toString()).setFont(regularFont)));
            materialTable.addCell(new Cell().add(new Paragraph(amount.toString()).setFont(regularFont)));
        }
        document.add(materialTable);
        document.add(new Paragraph(String.format("Итого по материалам: %.2f", materialTotal)).setFont(boldFont).setTextAlignment(TextAlignment.RIGHT));
        document.add(new Paragraph("\n"));

        // Итого по заказу
        BigDecimal orderTotal = workTotal.add(materialTotal);
        document.add(new Paragraph(String.format("Итого по заказу: %.2f", orderTotal)).setFont(boldFont).setFontSize(12).setTextAlignment(TextAlignment.RIGHT));
        document.add(new Paragraph("\n"));

        // Гарантийные условия
        String guaranteeText = "Сервисный центр Моя организация предоставляет гарантию на ремонт в течении трех месяцев, при условии соблюдения правил эксплуатации.\n" +
                "Устройство соответствует требованиям безопасности по ГОСТ 350829-95 и ГОСТ 12.2.006-87.\n\n" +
                "Особые отметки: \n" +
                "Вышеперечисленные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет. Изделие получено в исправном состоянии. Претензий к исполнителю в лице Сервисного центра Моя организация Заказчик не имеет.\n\n" +
                "Гарантийные обязательства:\n" +
                "Сервисный центр Моя организация предоставляет гарантию на ремонт в течении трех месяцев\n" +
                "Гарантийный ремонт осуществляется при условии правильного и чёткого заполнения гарантийного талона, распространяется только на неисправности, устранённые в результате произведённого ремонта. Гарантийный ремонт не распространяется на аксессуары, поставляемые с оборудованием и аккумуляторные батареи. Сервисный центр может отказать в гарантийном ремонте в следующих случаях:\n" +
                "- неправильно заполненных документах;\n" +
                "- нарушения сохранности гарантийных пломб;\n" +
                "- использования оборудования вместе с аксессуарами, не одобренными предприятием изготовителем, либо послужившим возникновению неисправности;\n" +
                "- повреждения, вызванные нарушением условий эксплуатации и хранения, несанкционированным вмешательством, залития жидкостями, механическим, химическим или тепловым воздействием, стихийные бедствия и природные явления;\n" +
                "- данные услуги по желанию клиента могут быть выполнены за отдельную плату.";
        document.add(new Paragraph(guaranteeText).setFont(regularFont).setFontSize(8));

        // Разделительная линия перед подписями
        document.add(new LineSeparator(new SolidLine()).setLineThrough().setMarginTop(10).setMarginBottom(10));

        // Подписи с линиями
        Table signatureTable = new Table(UnitValue.createPercentArray(new float[]{50, 50}));
        signatureTable.setWidth(UnitValue.createPercentValue(100));

        Cell leftCell = new Cell();
        leftCell.add(new Paragraph("Выдал: __________________ // Сосл").setFont(regularFont));
        leftCell.setBorder(null);
        signatureTable.addCell(leftCell);

        Cell rightCell = new Cell();
        rightCell.add(new Paragraph("Получил: __________________ // " + client.name()).setFont(regularFont));
        rightCell.setBorder(null);
        signatureTable.addCell(rightCell);

        document.add(signatureTable);
    }

    private void generateRefusalAct(Document document, OrderInfoResponseDto order) throws IOException {
        CustomerClientDto client = order.customerClientDto();
        List<ModelResponseDto> models = order.modelDtoList();
        String equipment = models.isEmpty() ? "-" : models.get(0).nameModel();

        PdfFont regularFont = getRegularFont();
        PdfFont boldFont = getBoldFont();

        String marks = order.marksOrder() == null ? "" : order.marksOrder().stream()
                .map(MarkOrderResponseDto::name)
                .collect(Collectors.joining(", "));
        if (marks.isEmpty()) marks = "-";

        // Шапка
        document.add(new Paragraph("Моя организация").setFont(boldFont).setFontSize(14).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph("89628858288").setFont(regularFont).setFontSize(10).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph("\n"));

        // Заголовок
        Paragraph title = new Paragraph(String.format("Акт отказа от работ №%s от %sг.",
                order.numberOrder(), order.dateOrder() != null ? order.dateOrder().format(DateTimeFormatter.ofPattern("dd.MM.yyyy")) : LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"))))
                .setFont(boldFont).setFontSize(12).setTextAlignment(TextAlignment.CENTER);
        document.add(title);
        document.add(new Paragraph("\n"));

        // Информация о заказчике – таблица с двумя колонками (30/70)
        Table infoTable = new Table(UnitValue.createPercentArray(new float[]{30, 70}));
        infoTable.setWidth(UnitValue.createPercentValue(100));
        addInfoRow(infoTable, "Заказчик:", String.format("%s (КОД:%d)", client.name(), client.id()), regularFont);
        addInfoRow(infoTable, "Номер тел.:", client.phoneClient(), regularFont);
        addInfoRow(infoTable, "Оборудование:", equipment, regularFont);
        addInfoRow(infoTable, "Неисправность:", order.orderDescription(), regularFont);
        addInfoRow(infoTable, "Особые отметки:", marks, regularFont);
        document.add(infoTable);
        document.add(new Paragraph("\n"));

        // Исполнитель
        document.add(new Paragraph("Исполнитель: Сервисный центр Моя организация").setFont(regularFont).setFontSize(10));
        document.add(new Paragraph("\n"));

        // Текст отказа
        String refusalText = "Оборудование выдано заказчику без оплаты и без оказания услуг, в связи с отказом заказчика от ремонта, не возможностью ремонта, либо ремонт признан не рентабельным.\n\n" +
                "Особые отметки: Заказчик согласен с тем, что ремонт оборудования не рентабелен, не возможен в связи с отсутствием деталей , либо по другим техническим причинам. Изделие получено, Претензий к исполнителю в лице Сервисного центра Моя организация Заказчик не имеет.";
        document.add(new Paragraph(refusalText).setFont(regularFont).setFontSize(10));
        document.add(new Paragraph("\n"));

        // Подписи (как в акте выполненных работ)
        Table signatureTable = new Table(UnitValue.createPercentArray(new float[]{50, 50}));
        signatureTable.setWidth(UnitValue.createPercentValue(100));
        Cell leftCell = new Cell();
        leftCell.add(new Paragraph("Выдал: __________________ // Сосл").setFont(regularFont));
        leftCell.setBorder(null);
        signatureTable.addCell(leftCell);
        Cell rightCell = new Cell();
        rightCell.add(new Paragraph("Получил: __________________ // " + client.name()).setFont(regularFont));
        rightCell.setBorder(null);
        signatureTable.addCell(rightCell);
        document.add(signatureTable);
    }

    // Вспомогательный метод для добавления строк в таблицу с 4 колонками
    private void addInfoRow(Table table, String label1, String value1, String label2, String value2, PdfFont font) {
        table.addCell(new Cell().add(new Paragraph(label1).setFont(font)).setBorder(null));
        table.addCell(new Cell().add(new Paragraph(value1 == null ? "-" : value1).setFont(font)).setBorder(null));
        table.addCell(new Cell().add(new Paragraph(label2).setFont(font)).setBorder(null));
        table.addCell(new Cell().add(new Paragraph(value2 == null ? "-" : value2).setFont(font)).setBorder(null));
    }

    // Вспомогательный метод для добавления заголовка таблицы
    private void addTableHeader(Table table, String[] headers, PdfFont boldFont) {
        for (String header : headers) {
            table.addCell(new Cell().add(new Paragraph(header).setFont(boldFont)).setBackgroundColor(DeviceGray.WHITE));
        }
    }



    private void generateReceiptForOrder(Document document, OrderInfoResponseDto order) throws IOException {
        CustomerClientDto client = order.customerClientDto();
        List<ModelResponseDto> models = order.modelDtoList();
        String equipment = models.isEmpty() ? "-" : models.get(0).nameModel();
        String serial = models.isEmpty() ? "-" : models.get(0).serialNumber();

        ReceiptData data = new ReceiptData(
                order.numberOrder(),                                   // receiptNumber
                order.dateOrder() != null ? order.dateOrder() : LocalDate.now(), // receiptDate
                "Моя организация",                                     // organizationName
                "89628858288",                                         // organizationPhone
                order.numberOrder(),                                   // orderNumber
                client.name(),                                       // clientName
                client.id(),                                           // clientCode
                client.phoneClient(),                                  // clientPhone
                equipment,                                             // equipmentName
                serial,                                                // serialNumber
                order.orderDescription(),                              // malfunction
                order.productCondition(),                              // condition
                "",                                                    // specialMarks
                "Сосл",                                                // acceptedBy
                "",                                                    // handedBy
                LocalDate.now().plusDays(14)  ,                         // expectedCompletionDate
                order.statusDto().name()
        );

        generateSingleReceipt(document, data);
    }

    public byte[] generateReceiptsForOrders(List<Long> orderIds) throws IOException {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(outputStream);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);

        for (Long orderId : orderIds) {
            OrderInfoResponseDto order = orderService.getOrderById(orderId);
            generateReceiptForOrder(document, order);
            document.add(new AreaBreak(AreaBreakType.NEXT_PAGE)); // разделитель страниц
        }

        document.close();
        return outputStream.toByteArray();
    }

    private ReceiptData toReceiptData(OrderInfoResponseDto order) {
        CustomerClientDto client = order.customerClientDto();
        List<ModelResponseDto> models = order.modelDtoList() == null ? List.of() : order.modelDtoList();
        ModelResponseDto firstModel = models.isEmpty() ? null : models.get(0);

        // Собираем отметки в строку
        String marks = order.marksOrder() == null ? "" : order.marksOrder().stream()
                .map(MarkOrderResponseDto::name)
                .collect(Collectors.joining(", "));

        return new ReceiptData(
                order.numberOrder(),
                order.dateOrder() != null ? order.dateOrder() : LocalDate.now(),
                "Моя организация",
                "89628858288",
                order.numberOrder(),
                client.name(),
                client.id(),
                client.phoneClient(),
                firstModel != null ? firstModel.nameModel() : "",
                firstModel != null ? firstModel.serialNumber() : "",
                order.orderDescription(),
                order.productCondition(),
                marks,   // особые отметки
                "Сосл",  // принял в ремонт
                "",      // сдал в ремонт (заполняется клиентом)
                LocalDate.now().plusDays(14),
                order.statusDto() != null ? order.statusDto().name() : ""
        );
    }


    public void generateSingleReceipt(Document document, ReceiptData data) throws IOException {
        PdfFont regularFont = getRegularFont();
        PdfFont boldFont = getBoldFont();

        // Шапка
        document.add(new Paragraph(data.organizationName()).setFont(boldFont).setFontSize(14).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph(data.organizationPhone()).setFont(regularFont).setFontSize(10).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph("Статус заказа: " + data.status()).setFont(regularFont).setFontSize(10).setTextAlignment(TextAlignment.CENTER));
        document.add(new Paragraph("\n"));

        // Заголовок
        Paragraph title = new Paragraph(String.format("Квитанция №%s от %sг.",
                data.receiptNumber(), data.receiptDate().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"))))
                .setFont(boldFont).setFontSize(12).setTextAlignment(TextAlignment.CENTER);
        document.add(title);
        document.add(new Paragraph("\n"));

        // Таблица с данными
        Table infoTable = new Table(UnitValue.createPercentArray(new float[]{30, 70}));
        infoTable.setWidth(UnitValue.createPercentValue(100));
        addInfoRow(infoTable, "Заказчик:", String.format("%s (КОД:%d)", data.clientName(), data.clientCode()), regularFont);
        addInfoRow(infoTable, "Номер тел.:", data.clientPhone(), regularFont);
        addInfoRow(infoTable, "Оборудование:", data.equipmentName(), regularFont);
        addInfoRow(infoTable, "Неисправность:", data.malfunction(), regularFont);
        addInfoRow(infoTable, "Состояние:", data.condition(), regularFont);
        addInfoRow(infoTable, "Особые отметки:", data.specialMarks(), regularFont);
        document.add(infoTable);
        document.add(new Paragraph("\n"));

        // ТЕРМИНЫ И УСЛОВИЯ
        String[] terms = {
                "1. При наличии деталей ремонт осуществляется в срок до 14 дней, при отсутствии деталей, срок ремонта предварительно согласовывается.",
                "2. Сервисный центр не несет ответственности за возможную потерю данных и настроек в результате диагностики, замены комплектующих и ремонта оборудования.",
                "3. Заказчик принимает на себя риск возможной полной или частичной утраты работоспособности аппарата, в процессе ремонта из-за проявления скрытых дефектов и последствий тепловой обработки, а так же его дальнейшую не ремонтопригодность.",
                "4. Сервисный центр оставляет за собой право отказа в гарантийном ремонте в случаях: утери гарантийного талона, наличия механических повреждений, нарушения сохранности пломб, повреждениях, связанных с перепадами в электросети и наличия следов проникновения влаги.",
                "5. Гарантийный ремонт осуществляется в течение 14 рабочих дней.",
                "6. Оборудование, с согласия клиента принято без разборки и проверки внутренних неисправностей и повреждений. Клиент согласен, что все обнаруженные в процессе технического обслуживания (ремонта) неисправности возникли до сдачи оборудования в ремонт в Сервисный центр.",
                "7. В случае отказа заказчика в одностороннем порядке от не гарантийного ремонта, после согласования стоимости и началом выполнения работ, заказчиком возмещаются все расходы, понесённые Сервисным центром в целях надлежащего выполнения услуги (ст.32 и 33 Закона РФ ОЗПП)",
                "8. Заказчик обязуется забрать и оплатить отремонтированную аппаратуру в течении 14 дней с момента оповещения о готовности. По истечению 2-х месяцев от указанного срока аппаратура может быть реализована в счёт возмещения убытков Сервисного центра (согласно Правилам бытового обслуживания населения РФ)"
        };

        for (String term : terms) {
            Paragraph termPara = new Paragraph(term)
                    .setFont(regularFont).setFontSize(8).setMarginBottom(5);
            document.add(termPara);
        }

        // ПОДПИСИ
        document.add(new LineSeparator(new SolidLine()).setLineThrough().setMarginTop(10).setMarginBottom(10));

        // Подписи (как в предыдущем ответе)
        Table signatureTable = new Table(UnitValue.createPercentArray(new float[]{50, 50}));
        signatureTable.setWidth(UnitValue.createPercentValue(100));

        Cell leftCell = new Cell();
        leftCell.add(new Paragraph("Выдал: __________________ // Сосл").setFont(regularFont));
        leftCell.setBorder(null);
        signatureTable.addCell(leftCell);

        Cell rightCell = new Cell();
        rightCell.add(new Paragraph("Получил: __________________ // " + data.clientName()).setFont(regularFont));
        rightCell.setBorder(null);
        signatureTable.addCell(rightCell);

        document.add(signatureTable);

    }

    private void addInfoRow(Table table, String label, String value, PdfFont font) {
        table.addCell(new Cell().add(new Paragraph(label).setFont(font).setFontSize(10)));
        table.addCell(new Cell().add(new Paragraph(value == null ? "-" : value).setFont(font).setFontSize(10)));
    }
}

