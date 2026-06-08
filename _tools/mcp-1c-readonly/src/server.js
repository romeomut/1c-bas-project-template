#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { runQuery, textResult, q } from "./onec.js";

if (process.argv.includes("--help")) {
  console.log("mcp-1c-readonly: local stdio MCP server for 1C/BAS read-only investigations.");
  process.exit(0);
}

const server = new McpServer(
  { name: "mcp-1c-readonly", version: "0.1.0" },
  {
    instructions:
      "Use this server to inspect 1C/BAS infobases read-only. Prefer find_document before document-specific tools. Generic queries must start with ВЫБРАТЬ and should use ASCII aliases.",
  },
);

function assertMetadataName(value, label) {
  if (!/^[A-Za-zА-Яа-яЁё_][A-Za-zА-Яа-яЁё0-9_]*$/.test(value)) {
    throw new Error(`${label} must be a 1C metadata identifier.`);
  }
}

server.registerTool(
  "onec_query_readonly",
  {
    title: "Run Read-Only 1C Query",
    description:
      "Executes a 1C query through V83.COMConnector. Query text must start with ВЫБРАТЬ. Use ASCII aliases and ПРЕДСТАВЛЕНИЕ(...) for references.",
    inputSchema: {
      query: z.string(),
      params: z.record(z.any()).optional(),
      columns: z.array(z.string()).optional(),
      maxRows: z.number().int().positive().optional(),
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ query, params, columns, maxRows }) =>
    textResult(await runQuery({ query, params, columns, maxRows })),
);

server.registerTool(
  "onec_find_document",
  {
    title: "Find 1C Document",
    description:
      "Finds documents by metadata name, number, date, and optional presentation filters.",
    inputSchema: {
      documentName: z.string().describe("Metadata name without prefix, e.g. НачислениеОтпускаРаботникамОрганизаций"),
      number: z.string().optional(),
      date: z.string().optional().describe("YYYY-MM-DD"),
      organizationContains: z.string().optional(),
      employeeContains: z.string().optional(),
      limit: z.number().int().positive().default(20),
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ documentName, number, date, organizationContains, employeeContains, limit }) => {
    const where = [];
    const params = {};
    if (number) {
      where.push("Док.Номер = &Number");
      params.Number = number;
    }
    if (date) {
      where.push("НАЧАЛОПЕРИОДА(Док.Дата, ДЕНЬ) = &Date");
      params.Date = { type: "date", value: date };
    }
    if (organizationContains) {
      where.push(`ПРЕДСТАВЛЕНИЕ(Док.Организация) ПОДОБНО "%${q(organizationContains)}%"`);
    }
    if (employeeContains) {
      where.push(`ПРЕДСТАВЛЕНИЕ(Док.Сотрудник) ПОДОБНО "%${q(employeeContains)}%"`);
    }
    const query = `
ВЫБРАТЬ ПЕРВЫЕ ${Number(limit)}
    ПРЕДСТАВЛЕНИЕ(Док.Ссылка) КАК Presentation,
    Док.Номер КАК Number,
    Док.Дата КАК Date,
    ПРЕДСТАВЛЕНИЕ(Док.Организация) КАК Organization,
    ПРЕДСТАВЛЕНИЕ(Док.Сотрудник) КАК Employee,
    Док.ПериодРегистрации КАК RegistrationPeriod
ИЗ
    Документ.${documentName} КАК Док
${where.length ? `ГДЕ\n    ${where.join("\n    И ")}` : ""}
УПОРЯДОЧИТЬ ПО
    Док.Дата УБЫВ`;
    return textResult(
      await runQuery({
        query,
        params,
        columns: ["Presentation", "Number", "Date", "Organization", "Employee", "RegistrationPeriod"],
        maxRows: limit,
      }),
    );
  },
);

server.registerTool(
  "onec_get_tabular_section",
  {
    title: "Read Document Tabular Section",
    description:
      "Reads a document tabular section by document type, number/date filters, and tabular section name.",
    inputSchema: {
      documentName: z.string(),
      sectionName: z.string(),
      number: z.string(),
      date: z.string().describe("YYYY-MM-DD"),
      fields: z
        .array(z.string())
        .optional()
        .describe("Tabular section field names to read, e.g. ['Сотрудник', 'Ставка', 'Результат']."),
      limit: z.number().int().positive().default(200),
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ documentName, sectionName, number, date, fields = [], limit }) => {
    assertMetadataName(documentName, "documentName");
    assertMetadataName(sectionName, "sectionName");
    for (const field of fields) assertMetadataName(field, "fields item");

    const fieldSelect = fields.map((field, index) => `    ТЧ.${field} КАК F${index + 1}`);
    const outputColumns = ["Document", "LineNo", ...fields.map((_, index) => `F${index + 1}`)];
    const selectFields = [
      "    ПРЕДСТАВЛЕНИЕ(ТЧ.Ссылка) КАК Document",
      "    ТЧ.НомерСтроки КАК LineNo",
      ...fieldSelect,
    ].join(",\n");

    const query = `
ВЫБРАТЬ ПЕРВЫЕ ${Number(limit)}
${selectFields}
ИЗ
    Документ.${documentName}.${sectionName} КАК ТЧ
ГДЕ
    ТЧ.Ссылка.Номер = &Number
    И НАЧАЛОПЕРИОДА(ТЧ.Ссылка.Дата, ДЕНЬ) = &Date
УПОРЯДОЧИТЬ ПО
    ТЧ.НомерСтроки`;
    return textResult(
      await runQuery({
        query,
        params: { Number: number, Date: { type: "date", value: date } },
        columns: outputColumns,
        maxRows: limit,
      }),
    );
  },
);

server.registerTool(
  "onec_trace_vacation_average",
  {
    title: "Trace Vacation Average Salary Row",
    description:
      "Traces a row in Документ.НачислениеОтпускаРаботникамОрганизаций.РасчетСреднего to source accrual records. Designed for vacation average salary investigations.",
    inputSchema: {
      number: z.string(),
      date: z.string().describe("YYYY-MM-DD"),
      periodStart: z.string().describe("YYYY-MM-DD"),
      periodEnd: z.string().describe("YYYY-MM-DD"),
      amount: z.number().optional(),
      fullAmount: z.number().optional(),
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ number, date, periodStart, periodEnd, amount, fullAmount }) => {
    const amountFilter = [];
    const params = {
      Number: number,
      Date: { type: "date", value: date },
      PeriodStart: { type: "date", value: periodStart },
      PeriodEnd: { type: "date", value: periodEnd },
    };
    if (amount !== undefined) {
      amountFilter.push("Стр.Результат = &Amount");
      params.Amount = amount;
    }
    if (fullAmount !== undefined) {
      amountFilter.push("Стр.РезультатПолный = &FullAmount");
      params.FullAmount = fullAmount;
    }

    const query = `
ВЫБРАТЬ
    Стр.Ссылка КАК DocumentRef,
    Стр.Ссылка.Организация КАК OrganizationRef,
    Стр.Ссылка.Сотрудник КАК EmployeeRef,
    Стр.Ссылка.ПериодРегистрации КАК RegistrationPeriod,
    Стр.НомерСтроки КАК LineNo,
    Стр.ВидРасчета КАК AverageKindRef,
    ПРЕДСТАВЛЕНИЕ(Стр.ВидРасчета) КАК AverageKind,
    Стр.БазовыйПериодНачало КАК PeriodStart,
    Стр.БазовыйПериодКонец КАК PeriodEnd,
    Стр.Результат КАК RowAmount,
    Стр.РезультатПолный КАК RowFullAmount,
    Стр.КоэффициентПовышенияОкладов КАК RaiseCoef,
    Стр.КалендарныеДни КАК RowCalendarDays,
    Стр.Авторасчет КАК AutoCalc
ПОМЕСТИТЬ ВТСтрока
ИЗ
    Документ.НачислениеОтпускаРаботникамОрганизаций.РасчетСреднего КАК Стр
ГДЕ
    Стр.Ссылка.Номер = &Number
    И НАЧАЛОПЕРИОДА(Стр.Ссылка.Дата, ДЕНЬ) = &Date
    И Стр.БазовыйПериодНачало = &PeriodStart
    И Стр.БазовыйПериодКонец = &PeriodEnd
    ${amountFilter.length ? `И ${amountFilter.join("\n    И ")}` : ""}
;

ВЫБРАТЬ
    Осн.Ссылка КАК DocumentRef,
    Осн.ОтработаноДней КАК MonthWorkedDays,
    Осн.НормаДней КАК MonthNormDays,
    Осн.ОтработаноЧасов КАК MonthWorkedHours,
    Осн.НормаЧасов КАК MonthNormHours,
    Осн.КалендарныеДни КАК MonthCalendarDays
ПОМЕСТИТЬ ВТВремяМесяца
ИЗ
    ВТСтрока КАК Стр
        ВНУТРЕННЕЕ СОЕДИНЕНИЕ Документ.НачислениеОтпускаРаботникамОрганизаций.РасчетСреднего КАК Осн
        ПО Осн.Ссылка = Стр.DocumentRef
            И Осн.БазовыйПериодНачало = Стр.PeriodStart
            И Осн.БазовыйПериодКонец = Стр.PeriodEnd
            И Осн.ВидРасчета = ЗНАЧЕНИЕ(ПланВидовРасчета.СреднийЗаработок.ПоЗаработкуДляОтпуска)
;

ВЫБРАТЬ
    Премия.Сотрудник КАК EmployeeRef,
    Премия.Организация КАК OrganizationRef,
    Премия.БазовыйПериодНачало КАК BonusPeriodStart,
    Премия.БазовыйПериодКонец КАК BonusPeriodEnd,
    СУММА(Время.ОтработаноДней) КАК BonusWorkedDays,
    СУММА(Время.НормаДней) КАК BonusNormDays,
    СУММА(Время.ОтработаноЧасов) КАК BonusWorkedHours,
    СУММА(Время.НормаЧасов) КАК BonusNormHours
ПОМЕСТИТЬ ВТВремяПремии
ИЗ
    ВТСтрока КАК Стр
        ВНУТРЕННЕЕ СОЕДИНЕНИЕ РегистрРасчета.Начисления КАК Премия
        ПО Премия.Сотрудник = Стр.EmployeeRef
            И Премия.Организация = Стр.OrganizationRef
        ВНУТРЕННЕЕ СОЕДИНЕНИЕ ПланВидовРасчета.СреднийЗаработок.БазовыеВидыРасчета КАК База
        ПО База.Ссылка = Стр.AverageKindRef
            И База.ВидРасчета = Премия.ВидРасчета
        ВНУТРЕННЕЕ СОЕДИНЕНИЕ РегистрРасчета.Начисления КАК Время
        ПО Время.Сотрудник = Премия.Сотрудник
            И Время.Организация = Премия.Организация
            И НАЧАЛОПЕРИОДА(Время.ПериодДействия, МЕСЯЦ) МЕЖДУ НАЧАЛОПЕРИОДА(Премия.БазовыйПериодНачало, МЕСЯЦ)
                И НАЧАЛОПЕРИОДА(Премия.БазовыйПериодКонец, МЕСЯЦ)
ГДЕ
    Премия.ПериодРегистрации <= Стр.RegistrationPeriod
    И Премия.ПериодДействия >= НАЧАЛОПЕРИОДА(ДОБАВИТЬКДАТЕ(Стр.PeriodStart, МЕСЯЦ, -Премия.ВидРасчета.ЧислоМесяцев + 1), МЕСЯЦ)
    И Премия.ПериодДействия <= Стр.PeriodEnd
СГРУППИРОВАТЬ ПО
    Премия.Сотрудник,
    Премия.Организация,
    Премия.БазовыйПериодНачало,
    Премия.БазовыйПериодКонец
;

ВЫБРАТЬ
    ПРЕДСТАВЛЕНИЕ(Стр.DocumentRef) КАК VacationDocument,
    Стр.LineNo КАК LineNo,
    Стр.AutoCalc КАК AutoCalc,
    Стр.AverageKind КАК AverageKind,
    Стр.PeriodStart КАК PeriodStart,
    Стр.PeriodEnd КАК PeriodEnd,
    Стр.RowAmount КАК RowAmount,
    Стр.RowFullAmount КАК RowFullAmount,
    Стр.RaiseCoef КАК RaiseCoef,
    Стр.RowCalendarDays КАК RowCalendarDays,
    ПРЕДСТАВЛЕНИЕ(Начисления.Регистратор) КАК SourceDocument,
    Начисления.ПериодРегистрации КАК SourceRegistrationPeriod,
    Начисления.ПериодДействия КАК SourceActionPeriod,
    Начисления.ПериодДействияНачало КАК SourceActionStart,
    Начисления.ПериодДействияКонец КАК SourceActionEnd,
    ПРЕДСТАВЛЕНИЕ(Начисления.ВидРасчета) КАК SourceCalculationKind,
    Начисления.ВидРасчета.ЧислоМесяцев КАК BonusMonths,
    Начисления.БазовыйПериодНачало КАК BonusPeriodStart,
    Начисления.БазовыйПериодКонец КАК BonusPeriodEnd,
    Начисления.Результат КАК SourceAmount,
    ВремяМесяца.MonthWorkedDays КАК MonthWorkedDays,
    ВремяМесяца.MonthNormDays КАК MonthNormDays,
    ВремяМесяца.MonthWorkedHours КАК MonthWorkedHours,
    ВремяМесяца.MonthNormHours КАК MonthNormHours,
    ВремяМесяца.MonthCalendarDays КАК MonthCalendarDays,
    ВремяПремии.BonusWorkedDays КАК BonusWorkedDays,
    ВремяПремии.BonusNormDays КАК BonusNormDays,
    ВЫБОР КОГДА ВремяПремии.BonusWorkedDays <> 0
        ТОГДА Начисления.Результат / ВремяПремии.BonusWorkedDays
        ИНАЧЕ 0
    КОНЕЦ КАК AmountPerWorkedDay,
    ВЫБОР КОГДА ВремяПремии.BonusWorkedDays <> 0
        ТОГДА Начисления.Результат * ВремяМесяца.MonthWorkedDays / ВремяПремии.BonusWorkedDays
        ИНАЧЕ 0
    КОНЕЦ КАК CalculatedRowAmount
ИЗ
    ВТСтрока КАК Стр
        ВНУТРЕННЕЕ СОЕДИНЕНИЕ ПланВидовРасчета.СреднийЗаработок.БазовыеВидыРасчета КАК База
        ПО База.Ссылка = Стр.AverageKindRef
        ВНУТРЕННЕЕ СОЕДИНЕНИЕ РегистрРасчета.Начисления КАК Начисления
        ПО Начисления.Сотрудник = Стр.EmployeeRef
            И Начисления.Организация = Стр.OrganizationRef
            И Начисления.ПериодРегистрации <= Стр.RegistrationPeriod
            И Начисления.ВидРасчета = База.ВидРасчета
            И Начисления.ПериодДействия >= НАЧАЛОПЕРИОДА(ДОБАВИТЬКДАТЕ(Стр.PeriodStart, МЕСЯЦ, -Начисления.ВидРасчета.ЧислоМесяцев + 1), МЕСЯЦ)
            И Начисления.ПериодДействия <= Стр.PeriodEnd
        ЛЕВОЕ СОЕДИНЕНИЕ ВТВремяМесяца КАК ВремяМесяца
        ПО ВремяМесяца.DocumentRef = Стр.DocumentRef
        ЛЕВОЕ СОЕДИНЕНИЕ ВТВремяПремии КАК ВремяПремии
        ПО ВремяПремии.EmployeeRef = Начисления.Сотрудник
            И ВремяПремии.OrganizationRef = Начисления.Организация
            И ВремяПремии.BonusPeriodStart = Начисления.БазовыйПериодНачало
            И ВремяПремии.BonusPeriodEnd = Начисления.БазовыйПериодКонец`;

    const columns = [
      "VacationDocument",
      "LineNo",
      "AutoCalc",
      "AverageKind",
      "PeriodStart",
      "PeriodEnd",
      "RowAmount",
      "RowFullAmount",
      "RaiseCoef",
      "RowCalendarDays",
      "SourceDocument",
      "SourceRegistrationPeriod",
      "SourceActionPeriod",
      "SourceActionStart",
      "SourceActionEnd",
      "SourceCalculationKind",
      "BonusMonths",
      "BonusPeriodStart",
      "BonusPeriodEnd",
      "SourceAmount",
      "MonthWorkedDays",
      "MonthNormDays",
      "MonthWorkedHours",
      "MonthNormHours",
      "MonthCalendarDays",
      "BonusWorkedDays",
      "BonusNormDays",
      "AmountPerWorkedDay",
      "CalculatedRowAmount",
    ];
    return textResult(await runQuery({ query, params, columns, maxRows: 200 }));
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
